from datetime import timedelta

import stripe
from django.conf import settings
from django.contrib.auth.models import User
from django.core.mail import send_mail
from django.utils import timezone
from notificaciones.models import Notificacion
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from entrenamiento.models import Asistencia
from temario.models import ConvocatoriaExamen, DisciplinaAlumno

from .models import *
from .permisos import *
from .serializers import *


@api_view(["GET", "POST"])
def gimnasios(request):
    if request.method == "GET":
        membresias = Membresia.objects.filter(usuario=request.user, active=True)
        return Response(MembresiaSerializer(membresias, many=True).data)
    else:
        if Membresia.objects.filter(
            usuario=request.user, rol="propietario", gimnasio__estado="pendiente"
        ).exists():
            return Response({"error": "Ya tienes un gimnasio pendiente"}, status=400)
        gimnasio_srz = GimnasioSerializer(data=request.data)
        if not gimnasio_srz.is_valid():
            return Response(gimnasio_srz.errors, status=400)
        gimnasio = gimnasio_srz.save()
        Membresia.objects.create(
            usuario=request.user, gimnasio=gimnasio, rol="propietario"
        )
        return Response(gimnasio_srz.data, status=201)


@api_view(["POST"])
def pagar_gimnasio(request, gimnasio_id):
    membresia = Membresia.objects.filter(
        usuario=request.user, gimnasio_id=gimnasio_id, rol="propietario", active=True
    ).first()
    if membresia is None:
        return Response({"error": "No eres el propietario de este gimnasio"}, status=403)
    gimnasio = membresia.gimnasio
    if gimnasio.estado != "pendiente":
        return Response({"error": "Este gimnasio ya está activo"}, status=400)

    producto = {
        "currency": "eur",
        "unit_amount": settings.PRECIO_ALTA,
        "product_data": {"name": f"Alta de {gimnasio.nombre} en Kento"},
    }
    try:
        sesion = stripe.checkout.Session.create(
            api_key=settings.STRIPE_SECRET_KEY,
            mode="payment",
            line_items=[{"price_data": producto, "quantity": 1}],
            customer_email=request.user.email,
            metadata={"gimnasio_id": gimnasio.id},
            success_url=f"{settings.FRONTEND_URL}/?pago={{CHECKOUT_SESSION_ID}}",
            cancel_url=f"{settings.FRONTEND_URL}/",
        )
    except stripe.StripeError:
        return Response({"error": "No se ha podido iniciar el pago"}, status=502)
    return Response({"url": sesion.url})


@api_view(["POST"])
def confirmar_pago(request):
    try:
        sesion = stripe.checkout.Session.retrieve(
            request.data.get("sesion", ""), api_key=settings.STRIPE_SECRET_KEY
        )
    except stripe.StripeError:
        return Response({"error": "Ese pago no existe"}, status=400)
    if sesion.payment_status != "paid":
        return Response({"error": "El pago no se ha completado"}, status=400)

    membresia = Membresia.objects.filter(
        usuario=request.user,
        gimnasio_id=sesion.metadata["gimnasio_id"],
        rol="propietario",
    ).first()
    if membresia is None:
        return Response({"error": "No eres el propietario de este gimnasio"}, status=403)

    gimnasio = membresia.gimnasio
    gimnasio.activar()
    return Response(GimnasioSerializer(gimnasio).data)


@api_view(["GET"])
@permission_classes([EsMiembro])
def gimnasio(request, gimnasio_id):
    datos = GimnasioSerializer(request.membresia.gimnasio).data
    return Response({**datos, "rol": request.membresia.rol})


@api_view(["PATCH"])
@permission_classes([EsPropietario])
def editar_gimnasio(request, gimnasio_id):
    gimnasio = request.membresia.gimnasio
    gimnasio_srz = GimnasioSerializer(gimnasio, data=request.data, partial=True)
    if not gimnasio_srz.is_valid():
        return Response(gimnasio_srz.errors, status=400)
    if "logo" in request.data and gimnasio.logo:
        gimnasio.logo.delete(save=False)

    gimnasio_srz.save()
    return Response(gimnasio_srz.data)


@api_view(["PATCH", "DELETE"])
@permission_classes([EsEntrenador])
def invitacion(request, invitacion_id, gimnasio_id):
    invitacion = Invitacion.objects.filter(
        id=invitacion_id, gimnasio_id=gimnasio_id, estado__in=("enviada", "pendiente")
    ).first()
    if not invitacion:
        return Response({"error": "La invitacion no existe"}, status=404)

    if invitacion.rol != "alumno" and request.membresia.rol != "propietario":
        return Response(
            {"error": "Solo el propietario puede gestionar a los entrenadores"},
            status=403,
        )

    if request.method == "DELETE":
        invitacion.estado = "anulada"
        invitacion.save()
        return Response(status=204)

    estado = request.data.get("estado")
    if estado not in ("aceptada", "rechazada"):
        return Response({"error": "Ese estado no existe"}, status=400)
    if invitacion.estado != "pendiente":
        return Response({"error": "Todavía no ha pulsado Unirse"}, status=400)

    invitacion.resolver(estado)
    aceptada = estado == "aceptada"
    Notificacion.objects.create(
        usuario=invitacion.invitado,
        titulo=f"Invitación {estado}",
        texto=f"{invitacion.gimnasio.nombre} ha {'aceptado' if aceptada else 'rechazado'} tu entrada",
        enlace=f"/gimnasios/{gimnasio_id}" if aceptada else "/",
    )
    return Response(status=204)


@api_view(["GET"])
@permission_classes([AllowAny])
def ver_invitacion(request, codigo):
    invitacion = Invitacion.objects.filter(codigo=codigo).first()
    if not invitacion:
        return Response({"error": "No se encontro la invitacion"}, status=404)

    creador = invitacion.creada_por

    return Response(
        {
            "gimnasio": GimnasioSerializer(invitacion.gimnasio).data,
            "creador": creador.get_full_name() or creador.email,
            "rol": invitacion.rol,
            "active": invitacion.es_valida(),
            "email": invitacion.email,
        },
        status=200,
    )


# Mas adelante convertirlo en un metodo de Invitacion
@api_view(["POST"])
def unirse(request, codigo):
    invitacion = Invitacion.objects.filter(codigo=codigo).first()

    if not invitacion or not invitacion.es_valida():
        return Response(
            {"error": "Vuelve a solicitar otra invitacion al entrenador o propietario"},
            status=400,
        )

    if request.user.email.lower() != invitacion.email:
        return Response(
            {
                "error": f"Esta invitación es para {invitacion.email}. Entra con esa cuenta."
            },
            status=403,
        )
    if Membresia.objects.filter(
        usuario=request.user, gimnasio=invitacion.gimnasio, active=True
    ).exists():
        return Response({"error": "Ya perteneces a este gimnasio"}, status=400)

    invitacion.unirse(request.user)
    Notificacion.avisar_entrenadores(
        invitacion.gimnasio_id,
        "Pendiente de aceptar",
        f"{request.user.get_full_name() or request.user.email} quiere unirse como {invitacion.rol}",
        f"/gimnasios/{invitacion.gimnasio_id}",
    )
    return Response({"mensaje": "Listo: ahora tu entrenador tiene que aceptarte"})


@api_view(["GET"])
@permission_classes([EsEntrenador])
def miembros(request, gimnasio_id):
    membresias = request.membresia.gimnasio.alumnos()
    if request.query_params.get("todos"):
        membresias = Membresia.objects.filter(gimnasio_id=gimnasio_id, active=True)
    return Response(MiembroSerializer(membresias, many=True).data)


@api_view(["GET"])
@permission_classes([EsPropietario])
def equipo(request, gimnasio_id):
    membresias = (
        Membresia.objects.filter(gimnasio_id=gimnasio_id, active=True)
        .exclude(rol="alumno")
        .order_by("rol")
    )
    return Response(MiembroSerializer(membresias, many=True).data)


@api_view(["DELETE"])
@permission_classes([EsEntrenador])
def dar_de_baja(request, gimnasio_id, membresia_id):
    membresia = Membresia.objects.filter(
        id=membresia_id, gimnasio_id=gimnasio_id, active=True
    ).first()

    if not membresia:
        return Response({"error": "Este miembro no existe"}, status=404)

    if membresia.usuario == request.user:
        return Response({"error": "Para irte usa Salir del gimnasio"}, status=400)

    if membresia.rol != "alumno" and request.membresia.rol != "propietario":
        return Response(
            {"error": "Solo un propietario puede realizar esta accion"},
            status=403,
        )

    if membresia.rol == "propietario":
        propietarios = Membresia.objects.filter(
            gimnasio_id=gimnasio_id, rol="propietario", active=True
        ).count()
        if propietarios < 2:
            return Response(
                {"error": "El gimnasio no puede quedar sin propietario"},
                status=403,
            )
    membresia.active = False
    membresia.save()
    DisciplinaAlumno.objects.filter(
        usuario=membresia.usuario, disciplina__gimnasio_id=gimnasio_id
    ).update(active=False)
    return Response(status=204)


@api_view(["POST"])
@permission_classes([EsMiembro])
def salir(request, gimnasio_id):
    membresia = request.membresia

    if membresia.rol == "propietario":
        propietarios = Membresia.objects.filter(
            gimnasio_id=gimnasio_id, rol="propietario", active=True
        ).count()
        if propietarios < 2:
            return Response(
                {
                    "error": "Eres el unico propietario activo, no puede salir del gimnasio"
                },
                status=403,
            )
    membresia.active = False
    membresia.save()
    DisciplinaAlumno.objects.filter(
        usuario=membresia.usuario, disciplina__gimnasio_id=gimnasio_id
    ).update(active=False)
    return Response(status=204)


@api_view(["GET", "POST"])
@permission_classes([EsMiembro])
def amonestaciones(request, gimnasio_id):
    if request.method == "GET":
        amonestados = Amonestacion.objects.filter(gimnasio_id=gimnasio_id)

        if request.membresia.rol == "alumno":
            amonestados = amonestados.filter(alumno=request.user)
        else:
            alumno_id = request.query_params.get("alumno", "")
            if alumno_id.isdigit():
                amonestados = amonestados.filter(alumno_id=alumno_id)

        return Response(AmonestacionSerializer(amonestados, many=True).data)

    if request.membresia.rol == "alumno":
        return Response(
            {"error": "Solo los entrenadores pueden poner amonestaciones"}, status=403
        )

    amonestacion_srz = AmonestacionSerializer(data=request.data)
    if not amonestacion_srz.is_valid():
        return Response(amonestacion_srz.errors, status=400)

    alumno = amonestacion_srz.validated_data["alumno"]
    es_alumno = request.membresia.gimnasio.alumnos().filter(usuario=alumno).exists()
    if not es_alumno:
        return Response(
            {"error": "Este alumno no pertenece a este gimnasio"}, status=400
        )

    amonestacion = amonestacion_srz.save(gimnasio_id=gimnasio_id, autor=request.user)

    Notificacion.objects.create(
        usuario=alumno,
        titulo="Amonestacion",
        texto=f"{amonestacion.gravedad}: {amonestacion.motivo}",
        enlace=f"/gimnasios/{gimnasio_id}",
    )
    return Response(amonestacion_srz.data, status=201)


@api_view(["DELETE"])
@permission_classes([EsEntrenador])
def borrar_amonestacion(request, gimnasio_id, amonestacion_id):
    amonestacion = Amonestacion.objects.filter(
        id=amonestacion_id, gimnasio_id=gimnasio_id
    ).first()
    if not amonestacion:
        return Response({"error": "Esta amonestación no existe"}, status=404)
    amonestacion.delete()
    return Response(status=204)


@api_view(["POST"])
@permission_classes([EsEntrenador])
def enviar_aviso(request, gimnasio_id):
    aviso_srz = AvisoSerializer(data=request.data)
    if not aviso_srz.is_valid():
        return Response(aviso_srz.errors, status=400)
    datos = aviso_srz.validated_data
    alumnos = User.objects.filter(
        id__in=request.membresia.gimnasio.alumnos().values("usuario")
    )
    if "alumno" in datos:
        alumnos = alumnos.filter(id=datos["alumno"])
        if not alumnos.exists():
            return Response({"error": "Ese alumno no es de este gimnasio"}, status=400)

    for alumno in alumnos:
        Notificacion.objects.create(
            usuario=alumno,
            titulo=datos["titulo"],
            texto=datos.get("texto", ""),
            enlace=f"/gimnasios/{gimnasio_id}",
        )
    return Response({"enviados": len(alumnos)}, status=201)


@api_view(["GET"])
@permission_classes([EsEntrenador])
def datos_entrenador(request, gimnasio_id):
    hoy = timezone.localdate()
    alumnos = request.membresia.gimnasio.alumnos()
    asistencias = Asistencia.objects.filter(clase__disciplina__gimnasio_id=gimnasio_id)
    examen = (
        ConvocatoriaExamen.objects.filter(
            disciplina__gimnasio_id=gimnasio_id, fecha__gte=timezone.now()
        )
        .order_by("fecha")
        .first()
    )
    return Response(
        {
            "alumnos": alumnos.count(),
            "altas_30_dias": alumnos.filter(
                fecha_alta__date__gte=hoy - timedelta(days=30)
            ).count(),
            "asistencias_semana": asistencias.filter(
                clase__fecha__gt=hoy - timedelta(days=7), clase__fecha__lte=hoy
            ).count(),
            "asistencias_semana_anterior": asistencias.filter(
                clase__fecha__gt=hoy - timedelta(days=14),
                clase__fecha__lte=hoy - timedelta(days=7),
            ).count(),
            "proximo_examen": examen
            and {
                "fecha": examen.fecha,
                "disciplina": examen.disciplina.nombre,
                "inscritos": examen.examenes.count(),
            },
        }
    )


@api_view(["GET"])
@permission_classes([EsEntrenador])
def riesgo(request, gimnasio_id):
    gimnasio = request.membresia.gimnasio
    gimnasio.revisar_riesgos()

    en_riesgo = []
    motivados = []
    semana = timezone.localdate() - timedelta(days=7)
    for membresia in gimnasio.alumnos().select_related("usuario", "riesgo"):
        riesgo = membresia.riesgo
        if riesgo.nivel != "bajo" and not riesgo.atendido():
            en_riesgo.append(riesgo)
        texto = membresia.motivacion()
        if texto:
            motivados.append(
                {
                    "usuario": UsuarioSerializer(membresia.usuario).data,
                    "texto": texto,
                    "clases_semana": len(
                        [dia for dia in membresia.dias_de_clase() if dia > semana]
                    ),
                }
            )

    en_riesgo.sort(key=lambda riesgo: riesgo.puntuacion, reverse=True)
    return Response(
        {
            "alto": len([r for r in en_riesgo if r.nivel == "alto"]),
            "medio": len([r for r in en_riesgo if r.nivel == "medio"]),
            "en_riesgo": RiesgoSerializer(en_riesgo, many=True).data,
            "motivados": motivados,
        }
    )


@api_view(["POST"])
@permission_classes([EsEntrenador])
def atender(request, gimnasio_id, usuario_id):
    membresia = request.membresia.gimnasio.alumnos().filter(usuario_id=usuario_id).first()
    if not membresia:
        return Response({"error": "Este alumno no es de este gimnasio"}, status=404)

    riesgo, _ = membresia.actualizar_riesgo()
    Atencion.objects.create(
        gimnasio_id=gimnasio_id,
        alumno=membresia.usuario,
        entrenador=request.user,
        nota=request.data.get("nota", ""),
        nivel=riesgo.nivel,
    )
    return Response(status=201)


@api_view(["GET", "POST"])
@permission_classes([EsEntrenador])
def invitaciones(request, gimnasio_id):
    gimnasio = request.membresia.gimnasio

    if request.method == "GET":
        lista = Invitacion.objects.filter(
            gimnasio=gimnasio, estado__in=("enviada", "pendiente")
        )
        if request.membresia.rol != "propietario":
            lista = lista.filter(rol="alumno")
        return Response(InvitacionSerializer(lista, many=True).data)

    invitacion_srz = InvitacionSerializer(data=request.data)
    if not invitacion_srz.is_valid():
        return Response(invitacion_srz.errors, status=400)
    datos = invitacion_srz.validated_data

    if datos["rol"] != "alumno" and request.membresia.rol != "propietario":
        return Response(
            {"error": "Solo el propietario puede invitar entrenadores"}, status=403
        )

    email = datos["email"].lower()
    if Membresia.objects.filter(
        gimnasio=gimnasio, usuario__email__iexact=email, active=True
    ).exists():
        return Response({"error": "Esa persona ya es del gimnasio"}, status=400)

    if Invitacion.objects.filter(
        gimnasio=gimnasio, email__iexact=email, estado__in=("enviada", "pendiente")
    ).exists():
        return Response({"error": "Ya tienes una invitación sin responder"}, status=400)

    invitacion = invitacion_srz.save(
        gimnasio=gimnasio, creada_por=request.user, email=email
    )
    send_mail(
        f"Te invitan a {gimnasio.nombre} en Kento",
        f"{request.user.get_full_name() or request.user.email} te invita a "
        f"{gimnasio.nombre} como {invitacion.rol}.\n\n"
        f"Entra con este email y pulsa «Unirse»:\n"
        f"{settings.FRONTEND_URL}/invitacion/{invitacion.codigo}\n\n"
        "La invitación caduca en 7 días.",
        None,
        [email],
    )
    return Response(InvitacionSerializer(invitacion).data, status=201)


@api_view(["GET", "POST"])
@permission_classes([EsEntrenador])
def salas(request, gimnasio_id):
    if request.method == "GET":
        lista = Sala.objects.filter(gimnasio_id=gimnasio_id).order_by("nombre")
        return Response(SalaSerializer(lista, many=True).data)

    if request.membresia.rol != "propietario":
        return Response({"error": "Solo el propietario puede crear salas"}, status=403)

    sala_srz = SalaSerializer(data=request.data)
    if not sala_srz.is_valid():
        return Response(sala_srz.errors, status=400)
    if Sala.objects.filter(
        gimnasio_id=gimnasio_id, nombre__iexact=sala_srz.validated_data["nombre"]
    ).exists():
        return Response({"error": "Ya existe esta sala"}, status=400)

    sala_srz.save(gimnasio_id=gimnasio_id)
    return Response(sala_srz.data, status=201)


@api_view(["PATCH", "DELETE"])
@permission_classes([EsPropietario])
def sala(request, gimnasio_id, sala_id):
    sala = Sala.objects.filter(id=sala_id, gimnasio_id=gimnasio_id).first()
    if not sala:
        return Response({"error": "Esta sala no existe"}, status=404)

    if request.method == "DELETE":
        sala.delete()
        return Response(status=204)

    sala_srz = SalaSerializer(sala, data=request.data, partial=True)
    if not sala_srz.is_valid():
        return Response(sala_srz.errors, status=400)
    if (
        Sala.objects.filter(
            gimnasio_id=gimnasio_id,
            nombre__iexact=sala_srz.validated_data.get("nombre"),
        )
        .exclude(id=sala.id)
        .exists()
    ):
        return Response({"error": "Ya existe una sala con ese nombre"}, status=400)
    sala_srz.save()
    return Response(sala_srz.data)


@api_view(["GET"])
@permission_classes([EsMiembro])
def ficha_alumno(request, gimnasio_id, usuario_id):
    es_alumno = request.membresia.rol == "alumno"
    if es_alumno and usuario_id != request.user.id:
        return Response({"error": "Solo puedes ver tu ficha"}, status=403)
    membresia = request.membresia.gimnasio.alumnos().filter(usuario_id=usuario_id).first()
    if not membresia:
        return Response({"error": "Este alumno no es de este gimnasio"}, status=404)
    if not es_alumno:
        membresia.actualizar_riesgo()
    ficha_srz = FichaAlumnoSerializer(membresia, context={"con_riesgo": not es_alumno})
    return Response(ficha_srz.data)

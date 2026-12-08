from django.db import IntegrityError
from django.db.models import ProtectedError
from django.shortcuts import get_object_or_404
from django.utils import timezone
from gimnasios.models import Membresia
from gimnasios.permisos import EntrenadorEdita, EsEntrenador, EsMiembro
from notificaciones.models import Notificacion
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response

from .models import *
from .requisitos import TIPOS
from .serializers import *


def guardar(serializer, status=200, **extra):
    if not serializer.is_valid():
        return Response(serializer.errors, status=400)
    try:
        serializer.save(**extra)
    except IntegrityError:
        return Response({"error": "Ya existe uno igual"}, status=400)
    return Response(serializer.data, status=status)


def borrar(objeto):
    try:
        objeto.delete()
    except ProtectedError:
        return Response(
            {"error": "No se puede borrar: hay alumnos o exámenes que lo usan"},
            status=400,
        )
    return Response(status=204)


@api_view(["GET"])
@permission_classes([EsMiembro])
def artes(request, gimnasio_id):
    lista = ArteMarcial.objects.order_by("nombre")
    return Response(ArteMarcialSerializer(lista, many=True).data)


@api_view(["GET"])
@permission_classes([EsMiembro])
def tipos_requisito(request, gimnasio_id):
    return Response(
        [
            {
                "tipo": tipo,
                "texto": requisito.texto,
                "parametros": requisito.parametros,
                "etiquetas": requisito.etiquetas,
            }
            for tipo, requisito in TIPOS.items()
        ]
    )


@api_view(["GET", "POST"])
@permission_classes([EntrenadorEdita])
def disciplinas(request, gimnasio_id):
    if request.method == "GET":
        lista = Disciplina.objects.filter(gimnasio_id=gimnasio_id).order_by("nombre")
        if request.query_params.get("mias"):
            lista = lista.filter(alumnos__usuario=request.user, alumnos__active=True)
        return Response(DisciplinaSerializer(lista, many=True).data)

    if request.membresia.rol != "propietario":
        return Response({"error": "Solo el propietario crea disciplinas"}, status=403)
    return guardar(
        DisciplinaSerializer(data=request.data), 201, gimnasio_id=gimnasio_id
    )


@api_view(["GET", "PATCH", "DELETE"])
@permission_classes([EntrenadorEdita])
def disciplina(request, gimnasio_id, disciplina_id):
    disciplina = get_object_or_404(
        Disciplina, id=disciplina_id, gimnasio_id=gimnasio_id
    )

    if request.method == "GET":
        return Response(TemarioSerializer(disciplina).data)
    if request.method == "DELETE":
        if request.membresia.rol != "propietario":
            return Response(
                {"error": "Solo el propietario borra disciplinas"}, status=403
            )
        return borrar(disciplina)
    return guardar(DisciplinaSerializer(disciplina, data=request.data, partial=True))


@api_view(["POST"])
@permission_classes([EsEntrenador])
def crear_bloque(request, gimnasio_id, disciplina_id):
    disciplina = get_object_or_404(
        Disciplina, id=disciplina_id, gimnasio_id=gimnasio_id
    )
    return guardar(BloqueSerializer(data=request.data), 201, disciplina=disciplina)


@api_view(["PATCH", "DELETE"])
@permission_classes([EsEntrenador])
def bloque(request, gimnasio_id, bloque_id):
    bloque = get_object_or_404(
        Bloque, id=bloque_id, disciplina__gimnasio_id=gimnasio_id
    )

    if request.method == "DELETE":
        return borrar(bloque)
    return guardar(BloqueSerializer(bloque, data=request.data, partial=True))


@api_view(["POST"])
@permission_classes([EsEntrenador])
def crear_grado(request, gimnasio_id, disciplina_id):
    disciplina = get_object_or_404(
        Disciplina, id=disciplina_id, gimnasio_id=gimnasio_id
    )
    grado_srz = GradoSerializer(data=request.data, context={"disciplina": disciplina})
    return guardar(grado_srz, 201, disciplina=disciplina)


@api_view(["PATCH", "DELETE"])
@permission_classes([EsEntrenador])
def grado(request, gimnasio_id, grado_id):
    grado = get_object_or_404(Grado, id=grado_id, disciplina__gimnasio_id=gimnasio_id)
    if request.method == "DELETE":
        return borrar(grado)

    grado_srz = GradoSerializer(
        grado, data=request.data, partial=True, context={"disciplina": grado.disciplina}
    )
    return guardar(grado_srz)


@api_view(["POST"])
@permission_classes([EsEntrenador])
def crear_requisito(request, gimnasio_id, grado_id):
    grado = get_object_or_404(Grado, id=grado_id, disciplina__gimnasio_id=gimnasio_id)
    return guardar(RequisitoSerializer(data=request.data), 201, grado=grado)


@api_view(["PATCH", "DELETE"])
@permission_classes([EsEntrenador])
def requisito(request, gimnasio_id, requisito_id):
    requisito = get_object_or_404(
        Requisito, id=requisito_id, grado__disciplina__gimnasio_id=gimnasio_id
    )

    if request.method == "DELETE":
        return borrar(requisito)
    return guardar(RequisitoSerializer(requisito, data=request.data))


@api_view(["POST"])
@permission_classes([EsEntrenador])
def crear_objetivo(request, gimnasio_id, grado_id):
    grado = get_object_or_404(Grado, id=grado_id, disciplina__gimnasio_id=gimnasio_id)
    objetivo_srz = ObjetivoSerializer(
        data=request.data, context={"disciplina": grado.disciplina}
    )
    return guardar(objetivo_srz, 201, grado=grado)


@api_view(["PATCH", "DELETE"])
@permission_classes([EsEntrenador])
def objetivo(request, gimnasio_id, objetivo_id):
    objetivo = get_object_or_404(
        Objetivo, id=objetivo_id, grado__disciplina__gimnasio_id=gimnasio_id
    )

    if request.method == "DELETE":
        return borrar(objetivo)
    objetivo_srz = ObjetivoSerializer(
        objetivo,
        data=request.data,
        partial=True,
        context={"disciplina": objetivo.grado.disciplina},
    )
    return guardar(objetivo_srz)


@api_view(["GET", "POST"])
@permission_classes([EsEntrenador])
def alumnos_disciplina(request, gimnasio_id, disciplina_id):
    disciplina = get_object_or_404(
        Disciplina, id=disciplina_id, gimnasio_id=gimnasio_id
    )

    if request.method == "GET":
        lista = disciplina.alumnos.filter(active=True).select_related("usuario")
        return Response(DisciplinaAlumnoSerializer(lista, many=True).data)

    alumno = get_object_or_404(
        Membresia,
        gimnasio_id=gimnasio_id,
        usuario_id=request.data.get("usuario"),
        active=True,
    ).usuario
    grado = get_object_or_404(
        Grado, id=request.data.get("grado"), disciplina=disciplina
    )
    if grado.subgrados.exists():
        return Response({"error": "Esto es una agrupacion de grados"}, status=400)

    inscripcion = DisciplinaAlumno.objects.filter(
        usuario=alumno, disciplina=disciplina
    ).first()
    if inscripcion and inscripcion.active:
        return Response({"error": "Ya pertenece a esta disciplina"}, status=400)
    elif inscripcion:
        inscripcion.active = True
        inscripcion.save()
    else:
        inscripcion = DisciplinaAlumno.apuntar(alumno, disciplina, grado)
    return Response(DisciplinaAlumnoSerializer(inscripcion).data, status=201)


@api_view(["GET"])
@permission_classes([EsMiembro])
def progreso(request, gimnasio_id, disciplina_id, usuario_id):
    if request.membresia.rol == "alumno" and usuario_id != request.user.id:
        return Response({"error": "Solo puedes ver tu progreso"}, status=403)
    inscripcion = get_object_or_404(
        DisciplinaAlumno,
        disciplina_id=disciplina_id,
        disciplina__gimnasio_id=gimnasio_id,
        usuario_id=usuario_id,
        active=True,
    )

    grado = inscripcion.siguiente_grado()
    requisitos = []
    objetivos = []
    if grado:
        requisitos = inscripcion.revisar(grado)
        for objetivo in grado.objetivos.select_related("bloque"):
            hecho = objetivo.progresos.filter(usuario_id=usuario_id).first()
            objetivos.append(
                {
                    "id": objetivo.id,
                    "titulo": objetivo.titulo,
                    "bloque": objetivo.bloque.nombre,
                    "obligatorio": objetivo.obligatorio,
                    "estado": hecho.estado if hecho else "pendiente",
                    "nota": hecho.nota if hecho else "",
                }
            )

    faltan_obligatorios = any(
        o["obligatorio"] and o["estado"] != "superado" for o in objetivos
    )
    cumple_requisitos = all(r["cumple"] for r in requisitos)
    listo = bool(grado) and cumple_requisitos and not faltan_obligatorios

    return Response(
        {
            "grado": inscripcion.grado_actual().nombre,
            "siguiente": grado.nombre if grado else None,
            "tipo_ascenso": grado.tipo_ascenso if grado else None,
            "requisitos": requisitos,
            "objetivos": objetivos,
            "listo": listo,
        }
    )


@api_view(["PUT"])
@permission_classes([EsEntrenador])
def evaluar(request, gimnasio_id, disciplina_id, usuario_id, objetivo_id):
    if usuario_id == request.user.id:
        return Response({"error": "No puedes evaluarte a ti mismo"}, status=403)
    inscripcion = get_object_or_404(
        DisciplinaAlumno,
        disciplina_id=disciplina_id,
        disciplina__gimnasio_id=gimnasio_id,
        usuario_id=usuario_id,
        active=True,
    )
    objetivo = get_object_or_404(
        Objetivo, id=objetivo_id, grado__disciplina_id=disciplina_id
    )
    progreso_srz = ProgresoSerializer(data=request.data)
    if not progreso_srz.is_valid():
        return Response(progreso_srz.errors, status=400)

    Progreso.objects.update_or_create(
        usuario=inscripcion.usuario,
        objetivo=objetivo,
        defaults={**progreso_srz.validated_data, "evaluador": request.user},
    )
    return Response(progreso_srz.data)


@api_view(["POST"])
@permission_classes([EsEntrenador])
def ascender(request, gimnasio_id, disciplina_id, usuario_id):
    if usuario_id == request.user.id:
        return Response({"error": "No puedes subirte de grado a ti mismo"}, status=403)
    inscripcion = get_object_or_404(
        DisciplinaAlumno,
        disciplina_id=disciplina_id,
        disciplina__gimnasio_id=gimnasio_id,
        usuario_id=usuario_id,
        active=True,
    )
    grado = inscripcion.siguiente_grado()
    if not grado or grado.tipo_ascenso == "examen_club":
        return Response({"error": "Este grado no se sube a mano"}, status=400)

    motivo = "federacion" if grado.tipo_ascenso == "examen_federacion" else "entrenador"
    inscripcion.ascender(grado, motivo)
    Notificacion.objects.create(
        usuario=inscripcion.usuario,
        titulo="¡Enhorabuena!",
        texto=f"Has conseguido el grado {grado.nombre}",
    )
    return Response({"grado": grado.nombre})


@api_view(["POST", "DELETE"])
@permission_classes([EsEntrenador])
def visto_bueno(request, gimnasio_id, disciplina_id, usuario_id):
    if usuario_id == request.user.id:
        return Response({"error": "No puedes darte el visto bueno a ti mismo"}, status=403)
    inscripcion = get_object_or_404(
        DisciplinaAlumno,
        disciplina_id=disciplina_id,
        disciplina__gimnasio_id=gimnasio_id,
        usuario_id=usuario_id,
        active=True,
    )
    grado = inscripcion.siguiente_grado()
    if not grado:
        return Response({"error": "Ya tiene el último grado"}, status=400)

    if request.method == "DELETE":
        VistoBueno.objects.filter(usuario_id=usuario_id, grado=grado).delete()
        return Response(status=204)

    VistoBueno.objects.get_or_create(
        usuario_id=usuario_id, grado=grado, defaults={"entrenador": request.user}
    )
    Notificacion.objects.create(
        usuario_id=usuario_id,
        titulo="Visto bueno del entrenador",
        texto=f"Tu entrenador te ve preparado para {grado.nombre}",
    )
    return Response(status=201)


@api_view(["GET", "POST"])
@permission_classes([EsEntrenador])
def convocatorias(request, gimnasio_id, disciplina_id):
    disciplina = get_object_or_404(
        Disciplina, id=disciplina_id, gimnasio_id=gimnasio_id
    )
    if request.method == "GET":
        lista = disciplina.convocatorias.all()
        return Response(ConvocatoriaSerializer(lista, many=True).data)

    return guardar(
        ConvocatoriaSerializer(data=request.data),
        201,
        disciplina=disciplina,
        creada_por=request.user,
    )


@api_view(["GET", "DELETE"])
@permission_classes([EsEntrenador])
def convocatoria(request, gimnasio_id, convocatoria_id):
    convocatoria = get_object_or_404(
        ConvocatoriaExamen,
        id=convocatoria_id,
        disciplina__gimnasio_id=gimnasio_id,
    )
    if request.method == "DELETE":
        return borrar(convocatoria)

    return Response(
        {
            **ConvocatoriaSerializer(convocatoria).data,
            "examenes": ExamenSerializer(convocatoria.examenes.all(), many=True).data,
            "candidatos": convocatoria.candidatos(),
        }
    )


@api_view(["POST"])
@permission_classes([EsEntrenador])
def inscribir_examen(request, gimnasio_id, convocatoria_id):
    convocatoria = get_object_or_404(
        ConvocatoriaExamen,
        id=convocatoria_id,
        disciplina__gimnasio_id=gimnasio_id,
    )
    inscripcion = get_object_or_404(
        DisciplinaAlumno,
        disciplina=convocatoria.disciplina,
        usuario_id=request.data.get("usuario"),
        active=True,
    )
    grado = inscripcion.siguiente_grado()
    if not grado or grado.tipo_ascenso != "examen_club":
        return Response({"error": "No le toca examen del club"}, status=400)
    if not grado.bloques_examen().exists():
        return Response({"error": "Ese grado no tiene objetivos"}, status=400)

    examen, creado = Examen.objects.get_or_create(
        convocatoria=convocatoria,
        usuario=inscripcion.usuario,
        defaults={"grado": grado},
    )
    if not creado:
        return Response({"error": "Ya está inscrito"}, status=400)

    fecha = timezone.localtime(examen.convocatoria.fecha)
    Notificacion.objects.create(
        usuario=inscripcion.usuario,
        titulo="Convocatoria de examen",
        texto=f"{grado.nombre}: {fecha:%d/%m a las %H:%M}",
        enlace=f"/gimnasios/{gimnasio_id}/examenes",
    )
    return Response(ExamenSerializer(examen).data, status=201)


@api_view(["GET"])
@permission_classes([EsMiembro])
def mis_examenes(request, gimnasio_id):
    lista = Examen.objects.filter(
        usuario=request.user, convocatoria__disciplina__gimnasio_id=gimnasio_id
    ).order_by("-convocatoria__fecha")
    return Response(ExamenSerializer(lista, many=True).data)


@api_view(["POST"])
@permission_classes([EsMiembro])
def confirmar_examen(request, gimnasio_id, examen_id):
    examen = get_object_or_404(
        Examen,
        id=examen_id,
        usuario=request.user,
        convocatoria__disciplina__gimnasio_id=gimnasio_id,
    )
    examen.confirmado = True
    examen.save()
    return Response(ExamenSerializer(examen).data)


@api_view(["PUT"])
@permission_classes([EsEntrenador])
def resultado_examen(request, gimnasio_id, examen_id):
    examen = get_object_or_404(
        Examen, id=examen_id, convocatoria__disciplina__gimnasio_id=gimnasio_id
    )
    if examen.usuario == request.user:
        return Response({"error": "No puedes evaluarte a ti mismo"}, status=403)
    inscripcion = get_object_or_404(
        DisciplinaAlumno,
        disciplina=examen.convocatoria.disciplina,
        usuario=examen.usuario,
        active=True,
    )
    if inscripcion.siguiente_grado() != examen.grado:
        return Response({"error": "El alumno ya no aspira a este grado"}, status=400)

    resultado_srz = ResultadoSerializer(data=request.data)
    if not resultado_srz.is_valid():
        return Response(resultado_srz.errors, status=400)
    datos = resultado_srz.validated_data
    bloque = get_object_or_404(examen.grado.bloques_examen(), id=datos["bloque"])

    ResultadoBloque.objects.update_or_create(
        examen=examen, bloque=bloque, defaults={"aprobado": datos["aprobado"]}
    )
    examen.evaluador = request.user
    examen.observacion = datos.get("observacion", examen.observacion)
    examen.save()

    if not examen.pendientes().exists():
        inscripcion.ascender(examen.grado, "examen", examen)
        Notificacion.objects.create(
            usuario=examen.usuario,
            titulo="¡Enhorabuena!",
            texto=f"Has conseguido el grado {examen.grado.nombre}",
            enlace=f"/gimnasios/{gimnasio_id}/examenes",
        )
    elif not datos["aprobado"]:
        Notificacion.objects.create(
            usuario=examen.usuario,
            titulo="Resultado del examen",
            texto=f"No has superado {bloque.nombre}",
            enlace=f"/gimnasios/{gimnasio_id}/examenes",
        )
    return Response(ExamenSerializer(examen).data)

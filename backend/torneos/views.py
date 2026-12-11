from django.db.models import Q
from django.shortcuts import get_object_or_404
from django.utils import timezone
from gimnasios.permisos import EntrenadorEdita, EsEntrenador
from notificaciones.models import Notificacion
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response

from .models import *
from .serializers import *


def error(texto):
    return Response({"error": texto}, status=400)


def buscar_torneo(gimnasio_id, torneo_id):
    return get_object_or_404(Torneo, id=torneo_id, gimnasio_id=gimnasio_id)


def avisar(torneo, inscripciones, titulo, texto):
    for inscripcion in inscripciones:
        Notificacion.objects.create(
            usuario=inscripcion.usuario,
            titulo=titulo,
            texto=texto,
            enlace=f"/gimnasios/{torneo.gimnasio_id}/torneos/{torneo.id}",
        )


@api_view(["GET", "POST"])
@permission_classes([EntrenadorEdita])
def torneos(request, gimnasio_id):
    if request.method == "GET":
        lista = Torneo.objects.filter(gimnasio_id=gimnasio_id)
        if request.membresia.rol == "alumno":
            lista = lista.filter(
                inscripciones__usuario=request.user, inscripciones__estado="participa"
            )
        return Response(TorneoSerializer(lista, many=True).data)

    torneo_srz = TorneoSerializer(
        data=request.data, context={"gimnasio_id": gimnasio_id}
    )
    if not torneo_srz.is_valid():
        return Response(torneo_srz.errors, status=400)
    torneo_srz.save(gimnasio_id=gimnasio_id)
    return Response(torneo_srz.data, status=201)


@api_view(["GET", "DELETE"])
@permission_classes([EntrenadorEdita])
def torneo(request, gimnasio_id, torneo_id):
    torneo = buscar_torneo(gimnasio_id, torneo_id)
    if request.method == "DELETE":
        if torneo.estado != "borrador":
            return error("Solo se puede borrar un borrador")
        torneo.delete()
        return Response(status=204)

    inscripciones = torneo.inscripciones.all()
    categorias = torneo.categorias.all()
    if request.membresia.rol == "alumno":
        inscripciones = inscripciones.filter(usuario=request.user, estado="participa")
        if not inscripciones.exists():
            return Response({"error": "No estás inscrito"}, status=404)
        categorias = categorias.filter(inscripciones__in=inscripciones)
        if torneo.estado in ("borrador", "inscripcion", "revision"):
            categorias = []

    return Response(
        {
            **TorneoSerializer(torneo).data,
            "inscripciones": InscripcionSerializer(inscripciones, many=True).data,
            "categorias": CategoriaSerializer(categorias, many=True).data,
        }
    )


@api_view(["POST"])
@permission_classes([EsEntrenador])
def avanzar(request, gimnasio_id, torneo_id):
    torneo = buscar_torneo(gimnasio_id, torneo_id)

    participantes = torneo.inscripciones.filter(estado="participa")

    if torneo.estado == "borrador":
        if not torneo.inscribir_alumnos():
            return error("No hay alumnos en esas disciplinas")
        torneo.estado = "inscripcion"
    elif torneo.estado == "inscripcion":
        if participantes.count() < 2:
            return error("Hacen falta al menos 2 participantes")
        for inscripcion in participantes:
            if not inscripcion.completa():
                nombre = inscripcion.usuario.get_full_name()
                return error(f"A {nombre} le faltan el peso, la edad o el sexo")
        torneo.agrupar()
        torneo.estado = "revision"
    elif torneo.estado == "revision":
        for categoria in torneo.categorias.all():
            if categoria.inscripciones.count() < 2:
                return error(f"Hay alguien sin rival en {categoria.nombre}")
        avisar(torneo, participantes, "Cuadros publicados", torneo.nombre)
        torneo.estado = "publicado"
    elif torneo.estado in ("publicado", "en_curso"):
        for categoria in torneo.categorias.all():
            if not categoria.podio():
                return error(f"Quedan combates en {categoria.nombre}")
        avisar(torneo, participantes, "Torneo terminado", torneo.nombre)
        torneo.estado = "finalizado"
    else:
        return error("El torneo ya ha terminado")

    torneo.save()
    return Response(TorneoSerializer(torneo).data)


@api_view(["PATCH"])
@permission_classes([EsEntrenador])
def inscripcion(request, gimnasio_id, torneo_id, inscripcion_id):
    torneo = buscar_torneo(gimnasio_id, torneo_id)
    inscripcion = get_object_or_404(torneo.inscripciones, id=inscripcion_id)
    if torneo.estado not in ("inscripcion", "revision"):
        return error("Ya no se pueden cambiar las inscripciones")

    inscripcion_srz = InscripcionSerializer(
        inscripcion, data=request.data, partial=True
    )
    if not inscripcion_srz.is_valid():
        return Response(inscripcion_srz.errors, status=400)
    cambios = inscripcion_srz.validated_data

    if torneo.estado == "inscripcion":
        if "categoria" in cambios:
            return error("Las categorías se hacen al cerrar la inscripción")
        inscripcion_srz.save()
        return Response(inscripcion_srz.data)

    datos_fisicos = "peso" in cambios or "sexo" in cambios or "edad" in cambios
    if datos_fisicos or cambios.get("estado") == "participa":
        return error("La inscripción está cerrada: solo se puede mover o descartar")

    categoria = cambios.get("categoria")
    if categoria:
        if categoria.torneo != torneo:
            return error("Esa categoría no es de este torneo")
        if inscripcion.estado != "participa":
            return error("Solo se puede mover a quien participa")
        menor = inscripcion.edad < 18
        for otro in categoria.inscripciones.all():
            if (otro.edad < 18) != menor:
                return error("Un menor no puede competir con un adulto")

    inscripcion_srz.save()
    if inscripcion.estado == "descartada":
        inscripcion.categoria = None
        inscripcion.save()
    torneo.generar_cuadros()
    return Response(inscripcion_srz.data)


@api_view(["PUT"])
@permission_classes([EsEntrenador])
def combate(request, gimnasio_id, torneo_id, combate_id):
    torneo = buscar_torneo(gimnasio_id, torneo_id)
    combate = get_object_or_404(Combate, id=combate_id, categoria__torneo=torneo)
    if torneo.estado not in ("publicado", "en_curso"):
        return error("El torneo no está en juego")
    if not combate.rojo or not combate.azul:
        return error("A este combate le falta un competidor")
    siguiente = combate.siguiente()
    if siguiente and siguiente.ganador:
        return error("El siguiente combate ya se ha disputado")

    resultado_srz = ResultadoSerializer(data=request.data)
    if not resultado_srz.is_valid():
        return Response(resultado_srz.errors, status=400)
    datos = resultado_srz.validated_data
    if datos["ganador"] not in (combate.rojo_id, combate.azul_id):
        return error("El ganador tiene que ser rojo o azul")

    combate.ganador_id = datos["ganador"]
    combate.metodo = datos["metodo"]
    combate.marcador = datos.get("marcador", "")
    combate.save()
    combate.pasar_ganador()

    torneo.estado = "en_curso"
    torneo.save()
    return Response(CombateSerializer(combate).data)


@api_view(["PATCH"])
@permission_classes([EsEntrenador])
def programar(request, gimnasio_id, torneo_id, combate_id):
    torneo = buscar_torneo(gimnasio_id, torneo_id)
    combate = get_object_or_404(Combate, id=combate_id, categoria__torneo=torneo)
    if torneo.estado not in ("publicado", "en_curso"):
        return error("Los combates se programan con los cuadros publicados")
    if combate.ganador:
        return error("Este combate ya se ha disputado")

    programacion_srz = ProgramacionSerializer(combate, data=request.data)
    if not programacion_srz.is_valid():
        return Response(programacion_srz.errors, status=400)
    programacion_srz.save()

    hora = timezone.localtime(combate.fecha).strftime("%d/%m a las %H:%M")
    sala = f" en {combate.sala.nombre}" if combate.sala else ""
    for usuario in (combate.rojo, combate.azul):
        if usuario:
            Notificacion.objects.create(
                usuario=usuario,
                titulo="Combate programado",
                texto=f"{torneo.nombre}: el {hora}{sala}",
                enlace=f"/gimnasios/{gimnasio_id}/torneos/{torneo.id}",
            )
    return Response(CombateSerializer(combate).data)


@api_view(["PUT"])
@permission_classes([EsEntrenador])
def horario(request, gimnasio_id, torneo_id):
    torneo = buscar_torneo(gimnasio_id, torneo_id)
    if torneo.estado == "finalizado":
        return error("El torneo ya ha terminado")

    horario_srz = HorarioSerializer(torneo, data=request.data, partial=True)
    if not horario_srz.is_valid():
        return Response(horario_srz.errors, status=400)
    duracion = horario_srz.validated_data.get("duracion_combate", torneo.duracion_combate)
    franjas = []
    for datos in request.data.get("franjas", []):
        franja_srz = FranjaSerializer(
            data=datos, context={"torneo": torneo, "duracion": duracion}
        )
        if not franja_srz.is_valid():
            return Response(franja_srz.errors, status=400)
        franjas.append(franja_srz)

    horario_srz.save()
    torneo.franjas.all().delete()
    for franja_srz in franjas:
        franja_srz.save(torneo=torneo)
    return Response(TorneoSerializer(torneo).data)


@api_view(["POST"])
@permission_classes([EsEntrenador])
def programar_todo(request, gimnasio_id, torneo_id):
    torneo = buscar_torneo(gimnasio_id, torneo_id)
    if torneo.estado not in ("publicado", "en_curso"):
        return error("Los combates se programan con los cuadros publicados")
    if not torneo.franjas.exists():
        return error("Añade al menos una franja al horario")

    programados = torneo.programar()
    avisar(
        torneo,
        torneo.inscripciones.filter(estado="participa"),
        "Horario de combates",
        f"Ya tienes el horario de {torneo.nombre}",
    )
    return Response({"programados": programados})


def avisar_combate(combate, titulo, texto):
    for usuario in (combate.rojo, combate.azul):
        Notificacion.objects.create(
            usuario=usuario,
            titulo=titulo,
            texto=texto,
            enlace=f"/gimnasios/{combate.gimnasio_id}/combates",
        )


@api_view(["GET", "POST"])
@permission_classes([EntrenadorEdita])
def combates_alumnos(request, gimnasio_id):
    if request.method == "GET":
        lista = Combate.objects.filter(gimnasio_id=gimnasio_id, categoria__isnull=True)
        if request.membresia.rol == "alumno":
            lista = lista.filter(Q(rojo=request.user) | Q(azul=request.user))
        lista = lista.order_by("-fecha", "-id")
        return Response(CombateSerializer(lista, many=True).data)

    combate_srz = NuevoCombateSerializer(
        data=request.data, context={"gimnasio_id": gimnasio_id}
    )
    if not combate_srz.is_valid():
        return Response(combate_srz.errors, status=400)
    combate = combate_srz.save(gimnasio_id=gimnasio_id)

    rivales = f"{combate.rojo.get_full_name()} contra {combate.azul.get_full_name()}"
    avisar_combate(combate, "Nuevo combate", rivales)
    return Response(CombateSerializer(combate).data, status=201)


@api_view(["PUT", "PATCH", "DELETE"])
@permission_classes([EsEntrenador])
def combate_alumnos(request, gimnasio_id, combate_id):
    combate = get_object_or_404(
        Combate, id=combate_id, gimnasio_id=gimnasio_id, categoria__isnull=True
    )

    if request.method == "DELETE":
        combate.delete()
        return Response(status=204)

    if combate.ganador:
        return error("Este combate ya se ha disputado")

    if request.method == "PATCH":
        fecha_srz = FechaCombateSerializer(combate, data=request.data)
        if not fecha_srz.is_valid():
            return Response(fecha_srz.errors, status=400)
        fecha_srz.save()
        return Response(CombateSerializer(combate).data)

    resultado_srz = ResultadoSerializer(data=request.data)
    if not resultado_srz.is_valid():
        return Response(resultado_srz.errors, status=400)
    datos = resultado_srz.validated_data
    if datos["ganador"] not in (combate.rojo_id, combate.azul_id):
        return error("El ganador tiene que ser rojo o azul")

    combate.ganador_id = datos["ganador"]
    combate.metodo = datos["metodo"]
    combate.marcador = datos.get("marcador", "")
    if not combate.fecha:
        combate.fecha = timezone.now()
    combate.save()

    ganador = combate.ganador.get_full_name()
    avisar_combate(combate, "Resultado del combate", f"Gana {ganador}")
    return Response(CombateSerializer(combate).data)


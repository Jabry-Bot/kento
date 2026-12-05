from datetime import date, timedelta

from cuentas.serializers import UsuarioSerializer
from django.shortcuts import get_object_or_404
from django.utils import timezone
from gimnasios.permisos import EntrenadorEdita, EsEntrenador, EsMiembro
from notificaciones.models import Notificacion
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response

from .models import *
from .serializers import *


@api_view(["GET", "POST"])
@permission_classes([EntrenadorEdita])
def horarios(request, gimnasio_id):
    if request.method == "GET":
        lista = Horario.objects.filter(
            disciplina__gimnasio_id=gimnasio_id
        ).select_related("disciplina", "sala", "entrenador")
        return Response(HorarioSerializer(lista, many=True).data)

    horario_srz = HorarioSerializer(
        data=request.data, context={"gimnasio_id": gimnasio_id}
    )
    if not horario_srz.is_valid():
        return Response(horario_srz.errors, status=400)
    horario = horario_srz.save()
    horario.generar_clases(max(horario.desde, timezone.localdate()))
    return Response(horario_srz.data, status=201)


@api_view(["PATCH", "DELETE"])
@permission_classes([EntrenadorEdita])
def horario(request, gimnasio_id, horario_id):
    horario = get_object_or_404(
        Horario, id=horario_id, disciplina__gimnasio_id=gimnasio_id
    )
    manana = timezone.localdate() + timedelta(days=1)

    if request.method == "DELETE":
        horario.clases.filter(fecha__gte=manana).delete()
        horario.delete()
        return Response(status=204)

    horario_srz = HorarioSerializer(
        horario, data=request.data, context={"gimnasio_id": gimnasio_id}
    )
    if not horario_srz.is_valid():
        return Response(horario_srz.errors, status=400)
    horario_srz.save()
    horario.clases.filter(fecha__gte=manana).delete()
    horario.generar_clases(max(horario.desde, manana))
    return Response(horario_srz.data)


@api_view(["GET", "POST"])
@permission_classes([EntrenadorEdita])
def clases(request, gimnasio_id):
    if request.method == "POST":
        clase_srz = ClaseSerializer(
            data=request.data, context={"gimnasio_id": gimnasio_id}
        )
        if not clase_srz.is_valid():
            return Response(clase_srz.errors, status=400)
        clase_srz.save()
        return Response(clase_srz.data, status=201)

    try:
        dia = date.fromisoformat(
            request.query_params.get("semana", str(timezone.localdate()))
        )
    except ValueError:
        return Response({"error": "Fecha no válida"}, status=400)
    lunes = dia - timedelta(days=dia.weekday())
    lista = Clase.objects.filter(
        disciplina__gimnasio_id=gimnasio_id,
        fecha__range=(lunes, lunes + timedelta(days=6)),
    ).select_related("disciplina", "sala", "entrenador")
    if request.membresia.rol == "alumno":
        lista = lista.filter(
            disciplina__alumnos__usuario=request.user, disciplina__alumnos__active=True
        )
    return Response(ClaseSerializer(lista, many=True).data)


@api_view(["POST"])
@permission_classes([EsEntrenador])
def cancelar_clase(request, gimnasio_id, clase_id):
    clase = get_object_or_404(Clase, id=clase_id, disciplina__gimnasio_id=gimnasio_id)
    if clase.cancelada:
        return Response({"error": "La clase ya está cancelada"}, status=400)
    if clase.fecha < timezone.localdate():
        return Response({"error": "No se puede cancelar una clase pasada"}, status=400)

    clase.cancelada = True
    clase.save()
    alumnos = clase.disciplina.alumnos.filter(active=True)
    Notificacion.objects.bulk_create(
        Notificacion(
            usuario_id=alumno.usuario_id,
            titulo="Clase cancelada",
            texto=f"{clase.disciplina.nombre} del {clase.fecha:%d/%m} a las {clase.hora_inicio:%H:%M}",
        )
        for alumno in alumnos
    )
    return Response(ClaseSerializer(clase).data)


@api_view(["GET"])
@permission_classes([EsEntrenador])
def qr_clase(request, gimnasio_id, clase_id):
    clase = get_object_or_404(Clase, id=clase_id, disciplina__gimnasio_id=gimnasio_id)
    if not clase.abierta():
        return Response({"error": "La clase no está abierta"}, status=400)
    return Response({"codigo": clase.codigo_qr()})


@api_view(["POST"])
@permission_classes([EsMiembro])
def fichar(request, gimnasio_id, clase_id):
    clase = get_object_or_404(Clase, id=clase_id, disciplina__gimnasio_id=gimnasio_id)
    if not clase.abierta():
        return Response({"error": "La clase no está abierta"}, status=400)
    if not clase.disciplina.alumnos.filter(usuario=request.user, active=True).exists():
        return Response({"error": "No estás apuntado a esta disciplina"}, status=403)
    if request.data.get("codigo") not in (clase.codigo_qr(), clase.codigo_qr(1)):
        return Response(
            {"error": "El código ha caducado, vuelve a escanear"}, status=400
        )

    Asistencia.objects.get_or_create(clase=clase, usuario=request.user)
    return Response({"mensaje": "Asistencia registrada"}, status=201)


@api_view(["GET"])
@permission_classes([EsEntrenador])
def asistencias(request, gimnasio_id, clase_id):
    clase = get_object_or_404(Clase, id=clase_id, disciplina__gimnasio_id=gimnasio_id)
    alumnos = clase.disciplina.alumnos.filter(active=True).select_related("usuario")

    lista = []
    for a in alumnos:
        datos = UsuarioSerializer(a.usuario).data
        datos["asistio"] = clase.asistencias.filter(usuario=a.usuario).exists()
        lista.append(datos)
    return Response(lista)


@api_view(["POST", "DELETE"])
@permission_classes([EsEntrenador])
def asistencia(request, gimnasio_id, clase_id, usuario_id):
    clase = get_object_or_404(Clase, id=clase_id, disciplina__gimnasio_id=gimnasio_id)
    if request.method == "DELETE":
        clase.asistencias.filter(usuario_id=usuario_id).delete()
        return Response(status=204)

    if not clase.disciplina.alumnos.filter(usuario_id=usuario_id, active=True).exists():
        return Response({"error": "No es alumno de esta disciplina"}, status=400)
    Asistencia.objects.get_or_create(
        clase=clase,
        usuario_id=usuario_id,
        defaults={"metodo": "manual", "marcada_por": request.user},
    )
    return Response(status=201)

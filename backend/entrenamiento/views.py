from datetime import date, timedelta

from django.shortcuts import get_object_or_404
from django.utils import timezone
from gimnasios.permisos import EntrenadorEdita, EsEntrenador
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

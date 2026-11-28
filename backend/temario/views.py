from django.db import IntegrityError
from django.db.models import ProtectedError
from django.shortcuts import get_object_or_404
from gimnasios.models import Membresia
from gimnasios.permisos import EntrenadorEdita, EsEntrenador, EsMiembro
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
            {"tipo": tipo, "texto": requisito.texto, "parametros": requisito.parametros}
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
        rol="alumno",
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
        for requisito in grado.requisitos.all():
            tipo = TIPOS[requisito.tipo]
            requisitos.append(
                {
                    "texto": tipo.texto,
                    "parametros": requisito.parametros,
                    "cumple": tipo.cumple(requisito.parametros, inscripcion, grado),
                }
            )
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

    return Response(
        {
            "grado": inscripcion.grado_actual().nombre,
            "siguiente": grado.nombre if grado else None,
            "requisitos": requisitos,
            "objetivos": objetivos,
            "listo": bool(grado) and all(r["cumple"] for r in requisitos),
        }
    )


@api_view(["PUT"])
@permission_classes([EsEntrenador])
def evaluar(request, gimnasio_id, disciplina_id, usuario_id, objetivo_id):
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

from django.urls import path

from . import views

urlpatterns = [
    path("artes/", views.artes, name="artes"),
    path("tipos-requisito/", views.tipos_requisito, name="tipos_requisito"),
    path("disciplinas/", views.disciplinas, name="disciplinas"),
    path("disciplinas/<int:disciplina_id>/", views.disciplina, name="disciplina"),
    path(
        "disciplinas/<int:disciplina_id>/bloques/",
        views.crear_bloque,
        name="crear_bloque",
    ),
    path(
        "disciplinas/<int:disciplina_id>/grados/", views.crear_grado, name="crear_grado"
    ),
    path("bloques/<int:bloque_id>/", views.bloque, name="bloque"),
    path("grados/<int:grado_id>/", views.grado, name="grado"),
    path(
        "grados/<int:grado_id>/requisitos/",
        views.crear_requisito,
        name="crear_requisito",
    ),
    path(
        "grados/<int:grado_id>/objetivos/", views.crear_objetivo, name="crear_objetivo"
    ),
    path("requisitos/<int:requisito_id>/", views.requisito, name="requisito"),
    path("objetivos/<int:objetivo_id>/", views.objetivo, name="objetivo"),
    path(
        "disciplinas/<int:disciplina_id>/alumnos/",
        views.alumnos_disciplina,
        name="alumnos_disciplina",
    ),
    path(
        "disciplinas/<int:disciplina_id>/alumnos/<int:usuario_id>/",
        views.progreso,
        name="progreso",
    ),
    path(
        "disciplinas/<int:disciplina_id>/alumnos/<int:usuario_id>/objetivos/<int:objetivo_id>/",
        views.evaluar,
        name="evaluar",
    ),
    path(
        "disciplinas/<int:disciplina_id>/alumnos/<int:usuario_id>/ascender/",
        views.ascender,
        name="ascender",
    ),
    path(
        "disciplinas/<int:disciplina_id>/alumnos/<int:usuario_id>/visto-bueno/",
        views.visto_bueno,
        name="visto_bueno",
    ),
    path(
        "disciplinas/<int:disciplina_id>/convocatorias/",
        views.convocatorias,
        name="convocatorias",
    ),
    path(
        "convocatorias/<int:convocatoria_id>/",
        views.convocatoria,
        name="convocatoria",
    ),
    path(
        "convocatorias/<int:convocatoria_id>/examenes/",
        views.inscribir_examen,
        name="inscribir_examen",
    ),
    path("examenes/", views.mis_examenes, name="mis_examenes"),
    path(
        "examenes/<int:examen_id>/confirmar/",
        views.confirmar_examen,
        name="confirmar_examen",
    ),
    path(
        "examenes/<int:examen_id>/resultados/",
        views.resultado_examen,
        name="resultado_examen",
    ),
]

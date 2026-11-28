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
]

from django.urls import path

from . import views

urlpatterns = [
    path("", views.torneos, name="torneos"),
    path("combates/", views.combates_alumnos, name="combates_alumnos"),
    path(
        "combates/<int:combate_id>/",
        views.combate_alumnos,
        name="combate_alumnos",
    ),
    path("<int:torneo_id>/", views.torneo, name="torneo"),
    path("<int:torneo_id>/avanzar/", views.avanzar, name="avanzar"),
    path(
        "<int:torneo_id>/inscripciones/<int:inscripcion_id>/",
        views.inscripcion,
        name="inscripcion",
    ),
    path(
        "<int:torneo_id>/combates/<int:combate_id>/",
        views.combate,
        name="combate",
    ),
    path(
        "<int:torneo_id>/combates/<int:combate_id>/programar/",
        views.programar,
        name="programar",
    ),
    path("<int:torneo_id>/horario/", views.horario, name="horario"),
    path("<int:torneo_id>/programar/", views.programar_todo, name="programar_todo"),
]

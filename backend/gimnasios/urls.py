from django.urls import path

from . import views

urlpatterns = [
    path("", views.gimnasios, name="gimnasios"),
    path("<int:gimnasio_id>/", views.gimnasio, name="gimnasio"),
    path("<int:gimnasio_id>/pagar/", views.pagar_gimnasio, name="pagar_gimnasio"),
    path("pago/confirmar/", views.confirmar_pago, name="confirmar_pago"),
    path("<int:gimnasio_id>/invitaciones/", views.invitaciones, name="invitaciones"),
    path(
        "<int:gimnasio_id>/invitaciones/<int:invitacion_id>/",
        views.invitacion,
        name="invitacion",
    ),
    path("invitaciones/<uuid:codigo>/", views.ver_invitacion, name="ver_invitacion"),
    path("invitaciones/<uuid:codigo>/unirse/", views.unirse, name="unirse"),
    path("<int:gimnasio_id>/miembros/", views.miembros, name="miembros"),
    path(
        "<int:gimnasio_id>/miembros/<int:membresia_id>/",
        views.dar_de_baja,
        name="dar_de_baja",
    ),
    path(
        "<int:gimnasio_id>/amonestaciones/", views.amonestaciones, name="amonestaciones"
    ),
    path(
        "<int:gimnasio_id>/amonestaciones/<int:amonestacion_id>/",
        views.borrar_amonestacion,
        name="borrar_amonestacion",
    ),
    path("<int:gimnasio_id>/avisos/", views.enviar_aviso, name="enviar_aviso"),
    path("<int:gimnasio_id>/datos/", views.datos_entrenador, name="datos_entrenador"),
    path("<int:gimnasio_id>/gestion/", views.editar_gimnasio, name="editar_gimnasio"),
    path("<int:gimnasio_id>/equipo/", views.equipo, name="equipo"),
    path("<int:gimnasio_id>/salas/", views.salas, name="salas"),
    path("<int:gimnasio_id>/salas/<int:sala_id>/", views.sala, name="sala"),
    path("<int:gimnasio_id>/salir/", views.salir, name="salir"),
    path(
        "<int:gimnasio_id>/alumnos/<int:usuario_id>/",
        views.ficha_alumno,
        name="ficha_alumno",
    ),
    path("<int:gimnasio_id>/riesgo/", views.riesgo, name="riesgo"),
    path(
        "<int:gimnasio_id>/riesgo/<int:usuario_id>/atendido/",
        views.atender,
        name="atender",
    ),
]

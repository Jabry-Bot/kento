from django.urls import path

from . import views

urlpatterns = [
    path("horarios/", views.horarios, name="horarios"),
    path("horarios/<int:horario_id>/", views.horario, name="horario"),
    path("clases/", views.clases, name="clases"),
    path(
        "clases/<int:clase_id>/cancelar/", views.cancelar_clase, name="cancelar_clase"
    ),
    path("clases/<int:clase_id>/qr/", views.qr_clase, name="qr_clase"),
    path("clases/<int:clase_id>/fichar/", views.fichar, name="fichar"),
    path("clases/<int:clase_id>/asistencias/", views.asistencias, name="asistencias"),
    path(
        "clases/<int:clase_id>/asistencias/<int:usuario_id>/",
        views.asistencia,
        name="asistencia",
    ),
]

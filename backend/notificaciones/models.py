from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer
from django.contrib.auth.models import User
from django.db import models, transaction


class Notificacion(models.Model):
    usuario = models.ForeignKey(
        User, on_delete=models.CASCADE, related_name="notificaciones"
    )
    titulo = models.CharField(max_length=100)
    texto = models.CharField(max_length=255, blank=True)
    enlace = models.CharField(max_length=200, blank=True)
    leida = models.BooleanField(default=False)
    fecha = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-fecha"]

    # Aqui habrá notificar por correo
    # Tambien las notificaciones del movil mas adelante.

    def save(self, *args, **kwargs):
        nueva = self.pk is None
        super().save(*args, **kwargs)
        if nueva:
            transaction.on_commit(self.enviar)

    def enviar(self):
        datos = {
            "id": self.id,
            "titulo": self.titulo,
            "texto": self.texto,
            "enlace": self.enlace,
            "leida": self.leida,
            "fecha": self.fecha.isoformat(),
        }
        mensaje = {"type": "notificacion", "datos": datos}
        grupo = f"usuario_{self.usuario_id}"

        capa = get_channel_layer()
        enviar_al_grupo = async_to_sync(capa.group_send)
        enviar_al_grupo(grupo, mensaje)

    @classmethod
    def avisar_entrenadores(cls, gimnasio_id, titulo, texto="", enlace=""):
        entrenadores = User.objects.filter(
            membresias__gimnasio_id=gimnasio_id,
            membresias__rol__in=("propietario", "entrenador"),
            membresias__active=True,
        )
        for entrenador in entrenadores:
            cls.objects.create(
                usuario=entrenador, titulo=titulo, texto=texto, enlace=enlace
            )

    def __str__(self):
        return f"{self.usuario} - {self.titulo}"

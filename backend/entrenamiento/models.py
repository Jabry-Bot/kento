import hashlib
import secrets
from datetime import datetime, timedelta

from django.contrib.auth.models import User
from django.db import models
from django.utils import timezone
from gimnasios.models import Sala
from temario.models import Disciplina

DIAS_SEMANA = (
    (0, "Lunes"),
    (1, "Martes"),
    (2, "Miércoles"),
    (3, "Jueves"),
    (4, "Viernes"),
    (5, "Sábado"),
    (6, "Domingo"),
)

METODOS_ASISTENCIA = (
    ("qr", "QR"),
    ("manual", "A mano"),
)


def generar_secreto():
    return secrets.token_hex(16)


class Horario(models.Model):
    disciplina = models.ForeignKey(
        Disciplina, on_delete=models.CASCADE, related_name="horarios"
    )
    sala = models.ForeignKey(
        Sala, on_delete=models.SET_NULL, null=True, blank=True, related_name="horarios"
    )
    entrenador = models.ForeignKey(
        User, on_delete=models.SET_NULL, null=True, blank=True, related_name="horarios"
    )
    dia_semana = models.PositiveSmallIntegerField(choices=DIAS_SEMANA)
    hora_inicio = models.TimeField()
    hora_fin = models.TimeField()
    grupo = models.CharField(max_length=100, blank=True)
    desde = models.DateField()
    hasta = models.DateField()

    class Meta:
        ordering = ["dia_semana", "hora_inicio"]

    def __str__(self):
        return f"{self.disciplina} - {self.get_dia_semana_display()} {self.hora_inicio:%H:%M}"

    def generar_clases(self, inicio):
        dia = inicio + timedelta(days=(self.dia_semana - inicio.weekday()) % 7)
        clases = []
        while dia <= self.hasta:
            clases.append(
                Clase(
                    disciplina=self.disciplina,
                    horario=self,
                    sala=self.sala,
                    entrenador=self.entrenador,
                    fecha=dia,
                    hora_inicio=self.hora_inicio,
                    hora_fin=self.hora_fin,
                    grupo=self.grupo,
                )
            )
            dia += timedelta(days=7)
        Clase.objects.bulk_create(clases)


class Clase(models.Model):
    disciplina = models.ForeignKey(
        Disciplina, on_delete=models.CASCADE, related_name="clases"
    )
    horario = models.ForeignKey(
        Horario, on_delete=models.SET_NULL, null=True, blank=True, related_name="clases"
    )
    sala = models.ForeignKey(
        Sala, on_delete=models.SET_NULL, null=True, blank=True, related_name="clases"
    )
    entrenador = models.ForeignKey(
        User, on_delete=models.SET_NULL, null=True, blank=True, related_name="clases"
    )
    fecha = models.DateField()
    hora_inicio = models.TimeField()
    hora_fin = models.TimeField()
    grupo = models.CharField(max_length=100, blank=True)
    cancelada = models.BooleanField(default=False)
    secreto = models.CharField(max_length=32, default=generar_secreto, editable=False)

    class Meta:
        ordering = ["fecha", "hora_inicio"]
        indexes = [models.Index(fields=["disciplina", "fecha"])]

    def abierta(self):
        ahora = timezone.localtime().replace(tzinfo=None)
        inicio = datetime.combine(self.fecha, self.hora_inicio) - timedelta(minutes=15)
        fin = datetime.combine(self.fecha, self.hora_fin)
        return not self.cancelada and inicio <= ahora <= fin

    def codigo_qr(self, minutos_antes=0):
        momento = timezone.now() - timedelta(minutes=minutos_antes)
        minuto = momento.strftime("%Y%m%d%H%M")
        return hashlib.sha256(f"{self.secreto}{minuto}".encode()).hexdigest()[:8]

    def __str__(self):
        return f"{self.disciplina} {self.fecha:%d/%m/%Y} {self.hora_inicio:%H:%M}"


class Asistencia(models.Model):
    clase = models.ForeignKey(
        Clase, on_delete=models.CASCADE, related_name="asistencias"
    )
    usuario = models.ForeignKey(
        User, on_delete=models.CASCADE, related_name="asistencias"
    )
    fecha_hora = models.DateTimeField(auto_now_add=True)
    metodo = models.CharField(max_length=10, choices=METODOS_ASISTENCIA, default="qr")
    marcada_por = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="asistencias_marcadas",
    )

    class Meta:
        unique_together = ("clase", "usuario")

    def __str__(self):
        return f"{self.usuario} - {self.clase}"

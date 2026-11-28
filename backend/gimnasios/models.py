import uuid
from datetime import timedelta

from django.contrib.auth.models import User
from django.core.exceptions import ValidationError
from django.db import models
from django.utils import timezone

ROLES = (
    ("propietario", "Propietario"),
    ("entrenador", "Entrenador"),
    ("alumno", "Alumno"),
)

ESTADOS_GIMNASIO = (
    ("pendiente", "Pendiente de activar"),
    ("activo", "Activo"),
    ("suspendido", "Suspendido"),
)


class Gimnasio(models.Model):
    nombre = models.CharField(max_length=150)
    ciudad = models.CharField(max_length=100, blank=True)
    logo = models.ImageField(upload_to="logos/", blank=True)
    creado = models.DateTimeField(auto_now_add=True)
    estado = models.CharField(
        max_length=15, choices=ESTADOS_GIMNASIO, default="pendiente"
    )

    def __str__(self):
        return self.nombre

    def alumnos(self):
        en_disciplina = models.Q(
            usuario__disciplinas__active=True,
            usuario__disciplinas__disciplina__gimnasio=self,
        )
        return (
            self.membresias.filter(active=True)
            .filter(models.Q(rol="alumno") | en_disciplina)
            .distinct()
        )


class Membresia(models.Model):
    usuario = models.ForeignKey(
        User, on_delete=models.CASCADE, related_name="membresias"
    )
    gimnasio = models.ForeignKey(
        Gimnasio, on_delete=models.CASCADE, related_name="membresias"
    )
    rol = models.CharField(max_length=15, choices=ROLES)
    active = models.BooleanField(default=True)
    fecha_alta = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ("usuario", "gimnasio")

    def __str__(self):
        return f"{self.gimnasio} ({self.rol}) -> {self.usuario}"


def caducidad_por_defecto():
    return timezone.now() + timedelta(days=7)


ESTADOS_INVITACION = (
    ("enviada", "Enviada"),
    ("pendiente", "Pendiente de aceptar"),
    ("aceptada", "Aceptada"),
    ("rechazada", "Rechazada"),
    ("anulada", "Anulada"),
)


class Invitacion(models.Model):
    gimnasio = models.ForeignKey(
        Gimnasio, on_delete=models.CASCADE, related_name="invitaciones"
    )
    email = models.EmailField()
    rol = models.CharField(max_length=15, choices=ROLES)
    codigo = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    creada_por = models.ForeignKey(User, on_delete=models.CASCADE)
    invitado = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="invitaciones",
    )
    # Sin parentesis se crea la fecha cuando se crea la invitacion.
    # Con parentesis se crea la fecha cuando arranca el server en DEV y PROD
    caduca = models.DateTimeField(default=caducidad_por_defecto)
    fecha_creacion = models.DateTimeField(auto_now_add=True)
    estado = models.CharField(
        max_length=15, choices=ESTADOS_INVITACION, default="enviada"
    )

    def es_valida(self):
        return self.estado == "enviada" and self.caduca > timezone.now()

    def unirse(self, usuario):
        self.invitado = usuario
        self.estado = "pendiente"
        self.save()

    def resolver(self, estado):
        self.estado = estado
        self.save()
        if estado == "aceptada":
            membresia, creada = Membresia.objects.get_or_create(
                usuario=self.invitado,
                gimnasio=self.gimnasio,
                defaults={"rol": self.rol},
            )
            if not creada:
                membresia.active = True
                membresia.rol = self.rol
                membresia.save()

    def __str__(self):
        return f"{self.gimnasio} -> {self.email} ({self.estado})"


GRAVEDADES = (
    ("leve", "Leve"),
    ("grave", "Grave"),
)


class Amonestacion(models.Model):
    gimnasio = models.ForeignKey(
        Gimnasio, on_delete=models.CASCADE, related_name="amonestaciones"
    )
    alumno = models.ForeignKey(
        User, on_delete=models.CASCADE, related_name="amonestaciones"
    )
    autor = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        related_name="amonestaciones_puestas",
    )
    motivo = models.CharField(max_length=255)
    gravedad = models.CharField(
        max_length=15, choices=GRAVEDADES, blank=False, default="leve"
    )
    fecha = models.DateField(auto_now_add=True)

    class Meta:
        ordering = [
            "-fecha",
        ]

    def __str__(self):
        return f"{self.alumno} - {self.gravedad} ({self.fecha})"


class Sala(models.Model):
    gimnasio = models.ForeignKey(
        Gimnasio, on_delete=models.CASCADE, related_name="salas"
    )
    nombre = models.CharField(max_length=100)

    class Meta:
        unique_together = ("gimnasio", "nombre")

    def __str__(self):
        return f"{self.gimnasio} - {self.nombre}"


RIESGOS = (
    ("bajo", "Bajo"),
    ("medio", "Medio"),
    ("alto", "Alto"),
)

MOTIVOS = (
    ("ausencia", "Dias sin venir"),
    ("asistencia_baja", "Asistencia en decadencia"),
    ("estancamiento", "Estancamiento de objetivos"),
    ("amonestaciones", "Amonestaciones recientes"),
    ("examen_proximo", "Examen cercano"),
    ("retomando", "Volviendo tras una ausencia"),
)


class Atencion(models.Model):
    gimnasio = models.ForeignKey(
        Gimnasio, on_delete=models.CASCADE, related_name="atenciones"
    )
    alumno = models.ForeignKey(
        User, on_delete=models.CASCADE, related_name="atenciones"
    )
    entrenador = models.ForeignKey(
        User, on_delete=models.SET_NULL, null=True, related_name="atenciones_puestas"
    )

    nota = models.TextField(blank=True)
    fecha = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-fecha"]

    def __str__(self):
        return f"{self.alumno} vigilancia puesta: {self.fecha}"


class RiesgoAlumno(models.Model):
    membresia = models.OneToOneField(
        Membresia, on_delete=models.CASCADE, related_name="riesgo"
    )
    puntuacion = models.PositiveIntegerField(default=0)
    nivel = models.CharField(max_length=10, choices=RIESGOS, default="bajo")
    motivos = models.JSONField(default=dict, blank=True)
    fecha_calculo = models.DateTimeField(auto_now=True)

    def clean(self):
        validos = dict(MOTIVOS)
        for motivo in self.motivos:
            if motivo not in validos:
                raise ValidationError(f"Motivo de riego no valido: {motivo}")

    def __str__(self):
        return f"{self.membresia.usuario} - {self.nivel}"

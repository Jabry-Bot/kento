import uuid
from datetime import timedelta

from django.contrib.auth.models import User
from django.core.exceptions import ValidationError
from django.db import models
from django.utils import timezone
from notificaciones.models import Notificacion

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

    def activar(self):
        self.estado = "activo"
        self.save()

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

    def revisar_riesgos(self):
        for membresia in self.alumnos().select_related("usuario"):
            riesgo, subio = membresia.actualizar_riesgo()
            if subio:
                Notificacion.avisar_entrenadores(
                    self.id,
                    "Alumno en riesgo alto",
                    f"{membresia.usuario.get_full_name()}: {' · '.join(riesgo.motivos.values())}",
                    f"/gimnasios/{self.id}",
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

    def dias_de_clase(self):
        fechas = self.usuario.asistencias.filter(
            clase__disciplina__gimnasio=self.gimnasio
        ).values_list("clase__fecha", flat=True)
        return sorted(set(fechas))

    def racha(self):
        semanas = set()
        for dia in self.dias_de_clase():
            semanas.add(dia - timedelta(days=dia.weekday()))

        hoy = timezone.localdate()
        lunes = hoy - timedelta(days=hoy.weekday())
        if lunes not in semanas:
            lunes -= timedelta(weeks=1)

        racha = 0
        while lunes in semanas:
            racha += 1
            lunes -= timedelta(weeks=1)
        return racha

    def calcular_riesgo(self):
        hoy = timezone.localdate()
        alta = timezone.localdate(self.fecha_alta)
        if (hoy - alta).days < 21:
            return 0, {}

        puntos = 0
        motivos = {}
        dias = self.dias_de_clase()

        sin_venir = (hoy - (dias[-1] if dias else alta)).days
        if sin_venir >= 10:
            puntos += 35 if sin_venir >= 21 else 20
            motivos["ausencia"] = f"{sin_venir} días sin venir"

        este_mes = sum(1 for dia in dias if (hoy - dia).days < 30)
        mes_anterior = sum(1 for dia in dias if 30 <= (hoy - dia).days < 60)
        if mes_anterior >= 4 and este_mes * 2 < mes_anterior:
            puntos += 25
            motivos["asistencia_baja"] = (
                f"asistencia en caída ({este_mes} clases este mes, {mes_anterior} el anterior)"
            )

        for posicion in range(len(dias) - 1, 0, -1):
            hueco = (dias[posicion] - dias[posicion - 1]).days
            if hueco >= 21:
                extra = 35 - 7 * (len(dias) - posicion)
                if extra > 0 and sin_venir < 10:
                    puntos += extra
                    motivos["retomando"] = f"vuelve tras {hueco} días sin venir"
                break

        disciplinas = self.usuario.disciplinas.filter(
            active=True, disciplina__gimnasio=self.gimnasio
        )
        if disciplinas.exists():
            superados = self.usuario.progresos.filter(
                estado="superado", objetivo__grado__disciplina__gimnasio=self.gimnasio
            )
            ultimo = superados.order_by("-fecha").first()
            if ultimo:
                parado = (hoy - timezone.localdate(ultimo.fecha)).days
            else:
                parado = (hoy - alta).days
            if parado >= 30:
                puntos += 25 if parado >= 60 else 10
                motivos["estancamiento"] = f"{parado} días sin progresar"

        amonestaciones = self.usuario.amonestaciones.filter(
            gimnasio=self.gimnasio, fecha__gte=hoy - timedelta(days=90)
        ).count()
        if amonestaciones >= 2:
            puntos += 15
            motivos["amonestaciones"] = f"{amonestaciones} amonestaciones en 90 días"

        if self.examen_cercano():
            puntos -= 15
            motivos["examen_proximo"] = "tiene un examen en menos de 45 días"

        return max(0, min(puntos, 100)), motivos

    def actualizar_riesgo(self):
        puntuacion, motivos = self.calcular_riesgo()
        nivel = "bajo"
        if puntuacion >= 60:
            nivel = "alto"
        elif puntuacion >= 30:
            nivel = "medio"

        riesgo, _ = RiesgoAlumno.objects.get_or_create(membresia=self)
        subio = nivel == "alto" and riesgo.nivel != "alto"
        riesgo.puntuacion = puntuacion
        riesgo.nivel = nivel
        riesgo.motivos = motivos
        riesgo.full_clean()
        riesgo.save()
        return riesgo, subio

    def examen_cercano(self):
        ahora = timezone.now()
        return (
            self.usuario.examenes.filter(
                confirmado=True,
                convocatoria__disciplina__gimnasio=self.gimnasio,
                convocatoria__fecha__range=(ahora, ahora + timedelta(days=45)),
            )
            .select_related("convocatoria")
            .order_by("convocatoria__fecha")
            .first()
        )

    def motivacion(self):
        examen = self.examen_cercano()
        if examen:
            return f"Examen el {timezone.localtime(examen.convocatoria.fecha):%d/%m}"
        for inscripcion in self.usuario.disciplinas.filter(
            active=True, disciplina__gimnasio=self.gimnasio
        ):
            grado = inscripcion.siguiente_grado()
            if not grado or grado.tipo_ascenso != "examen_club":
                continue
            requisitos = inscripcion.revisar(grado)
            if requisitos and all(requisito["cumple"] for requisito in requisitos):
                return f"Listo para {grado.nombre}"
        return None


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

ORDEN_RIESGO = {"bajo": 0, "medio": 1, "alto": 2}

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
    nivel = models.CharField(max_length=10, choices=RIESGOS, default="bajo")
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

    def atendido(self):
        membresia = self.membresia
        atencion = membresia.gimnasio.atenciones.filter(
            alumno=membresia.usuario, fecha__gte=timezone.now() - timedelta(days=14)
        ).first()
        return bool(atencion) and ORDEN_RIESGO[self.nivel] <= ORDEN_RIESGO[atencion.nivel]

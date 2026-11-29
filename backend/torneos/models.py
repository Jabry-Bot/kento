from cuentas.models import SEXOS, Perfil
from django.contrib.auth.models import User
from django.db import models
from gimnasios.models import Gimnasio, Sala
from temario.models import ArteMarcial, Disciplina, DisciplinaAlumno, Grado

ESTADOS_TORNEO = (
    ("borrador", "Borrador"),
    ("inscripcion", "Inscripción"),
    ("revision", "Revisión"),
    ("publicado", "Publicado"),
    ("en_curso", "En curso"),
    ("finalizado", "Finalizado"),
)

ESTADOS_INSCRIPCION = (
    ("participa", "Participa"),
    ("descartada", "Descartada"),
)

METODOS_VICTORIA = (
    ("puntos", "Puntos"),
    ("ko", "KO"),
    ("descalificacion", "Descalificación"),
    ("abandono", "Abandono"),
)

TOPES_EDAD = (7, 9, 11, 13, 15, 17, 34, 99)


class Torneo(models.Model):
    gimnasio = models.ForeignKey(
        Gimnasio, on_delete=models.CASCADE, related_name="torneos"
    )
    arte = models.ForeignKey(
        ArteMarcial, on_delete=models.PROTECT, related_name="torneos"
    )
    disciplinas = models.ManyToManyField(Disciplina, related_name="torneos")
    nombre = models.CharField(max_length=150)
    fecha = models.DateField()
    lugar = models.CharField(max_length=150, blank=True)
    estado = models.CharField(max_length=15, choices=ESTADOS_TORNEO, default="borrador")
    margen_peso = models.PositiveSmallIntegerField(default=10)
    max_categoria = models.PositiveSmallIntegerField(default=8)

    class Meta:
        ordering = ["-fecha"]

    def __str__(self):
        return f"{self.nombre} ({self.fecha:%d/%m/%Y})"

    def inscribir_alumnos(self):
        nuevas = []
        alumnos = DisciplinaAlumno.objects.filter(
            disciplina__in=self.disciplinas.all(), active=True
        )
        for alumno in alumnos:
            perfil, _ = Perfil.objects.get_or_create(usuario=alumno.usuario)
            inscripcion, creada = Inscripcion.objects.get_or_create(
                torneo=self,
                usuario=alumno.usuario,
                defaults={
                    "gimnasio": self.gimnasio,
                    "peso": perfil.peso,
                    "edad": perfil.edad,
                    "sexo": perfil.sexo,
                    "grado": alumno.grado_actual(),
                },
            )
            if creada:
                nuevas.append(inscripcion)
        return nuevas

    def agrupar(self):
        self.categorias.all().delete()
        grupos = {}
        for inscripcion in self.inscripciones.filter(estado="participa").order_by(
            "peso"
        ):
            grupos.setdefault(inscripcion.grupo(), []).append(inscripcion)

        for nombre, lista in grupos.items():
            categoria = None
            limite = 0
            for inscripcion in lista:
                if (
                    categoria is None
                    or inscripcion.peso > limite
                    or categoria.inscripciones.count() == self.max_categoria
                ):
                    margen = max(inscripcion.peso * self.margen_peso / 100, 3)
                    limite = inscripcion.peso + margen
                    categoria = Categoria.objects.create(
                        torneo=self, nombre=f"{nombre} - desde {inscripcion.peso} kg"
                    )
                inscripcion.categoria = categoria
                inscripcion.save()
        self.generar_cuadros()

    def generar_cuadros(self):
        for categoria in self.categorias.all():
            if categoria.inscripciones.exists():
                categoria.generar_cuadro()
            else:
                categoria.delete()


class Categoria(models.Model):
    torneo = models.ForeignKey(
        Torneo, on_delete=models.CASCADE, related_name="categorias"
    )
    nombre = models.CharField(max_length=100)

    def __str__(self):
        return f"{self.torneo.nombre} - {self.nombre}"

    def generar_cuadro(self):
        self.combates.all().delete()
        competidores = list(
            self.inscripciones.order_by("-grado__nivel", "-grado__orden", "id")
        )
        if len(competidores) < 2:
            return

        cabezas = [1]
        while len(cabezas) < len(competidores):
            suma = len(cabezas) * 2 + 1
            dobles = []
            for cabeza in cabezas:
                dobles += [cabeza, suma - cabeza]
            cabezas = dobles

        huecos = []
        for cabeza in cabezas:
            hay = cabeza <= len(competidores)
            huecos.append(competidores[cabeza - 1].usuario if hay else None)

        ronda = 1
        cuantos = len(huecos) // 2
        while cuantos:
            for posicion in range(cuantos):
                Combate.objects.create(
                    gimnasio=self.torneo.gimnasio,
                    categoria=self,
                    ronda=ronda,
                    posicion=posicion,
                )
            ronda += 1
            cuantos //= 2

        for combate in self.combates.filter(ronda=1):
            combate.rojo = huecos[combate.posicion * 2]
            combate.azul = huecos[combate.posicion * 2 + 1]
            if combate.azul is None:
                combate.ganador = combate.rojo
            combate.save()
            if combate.ganador:
                combate.pasar_ganador()

    def podio(self):
        final = self.combates.order_by("-ronda").first()
        if not final or not final.ganador:
            return []
        puestos = [("oro", final.ganador), ("plata", final.perdedor())]
        for semifinal in self.combates.filter(ronda=final.ronda - 1):
            if semifinal.perdedor():
                puestos.append(("bronce", semifinal.perdedor()))
        return [
            {"puesto": puesto, "nombre": usuario.get_full_name()}
            for puesto, usuario in puestos
        ]


class Inscripcion(models.Model):
    torneo = models.ForeignKey(
        Torneo, on_delete=models.CASCADE, related_name="inscripciones"
    )
    usuario = models.ForeignKey(
        User, on_delete=models.CASCADE, related_name="inscripciones"
    )
    gimnasio = models.ForeignKey(
        Gimnasio, on_delete=models.CASCADE, related_name="inscripciones"
    )
    categoria = models.ForeignKey(
        Categoria,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="inscripciones",
    )
    estado = models.CharField(
        max_length=15, choices=ESTADOS_INSCRIPCION, default="participa"
    )
    peso = models.DecimalField(max_digits=4, decimal_places=1, null=True, blank=True)
    edad = models.PositiveSmallIntegerField(null=True, blank=True)
    sexo = models.CharField(max_length=1, choices=SEXOS, blank=True)
    grado = models.ForeignKey(Grado, on_delete=models.SET_NULL, null=True, blank=True)

    class Meta:
        unique_together = ("torneo", "usuario")

    def __str__(self):
        return f"{self.usuario} - {self.torneo.nombre} ({self.estado})"

    def completa(self):
        return bool(self.peso and self.edad is not None and self.sexo)

    def grupo(self):
        for tope in TOPES_EDAD:
            if self.edad <= tope:
                break
        nivel = "Avanzado" if self.grado and self.grado.nivel >= 50 else "Novel"
        return f"{self.sexo} - hasta {tope} años - {nivel}"


class Combate(models.Model):
    gimnasio = models.ForeignKey(
        Gimnasio, on_delete=models.CASCADE, related_name="combates"
    )
    categoria = models.ForeignKey(
        Categoria,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name="combates",
    )
    fecha = models.DateTimeField(null=True, blank=True)
    sala = models.ForeignKey(
        Sala,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="combates",
    )
    ronda = models.PositiveSmallIntegerField(null=True, blank=True)
    posicion = models.PositiveSmallIntegerField(null=True, blank=True)
    rojo = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="combates_rojo",
    )
    azul = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="combates_azul",
    )
    ganador = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="combates_ganados",
    )
    metodo = models.CharField(max_length=20, choices=METODOS_VICTORIA, blank=True)
    marcador = models.CharField(max_length=20, blank=True)

    class Meta:
        ordering = ["ronda", "posicion"]
        unique_together = ("categoria", "ronda", "posicion")

    def __str__(self):
        return f"{self.rojo} - {self.azul}"

    def siguiente(self):
        return Combate.objects.filter(
            categoria=self.categoria,
            ronda=self.ronda + 1,
            posicion=self.posicion // 2,
        ).first()

    def pasar_ganador(self):
        siguiente = self.siguiente()
        if not siguiente:
            return
        if self.posicion % 2 == 0:
            siguiente.rojo = self.ganador
        else:
            siguiente.azul = self.ganador
        siguiente.save()

    def perdedor(self):
        if not self.ganador:
            return None
        return self.azul if self.ganador == self.rojo else self.rojo

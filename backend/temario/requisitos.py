# En la bd se guarda el requisito pero su valor puede ser distinto dependiento del requisito.
# Lo guardo en formato JSON para poder guardar cualquier tipo de dato. Pero no se puede meter cualquier
# cosa. Aqui se ponen los limites de lo que puede contener ese JSON para tenerlo controlado.

from django.utils import timezone

from cuentas.models import Perfil
from django.core.exceptions import ValidationError


class Requisito:
    texto = ""
    parametros = {}
    etiquetas = {}

    def validar(self, parametros):
        if not isinstance(parametros, dict):
            raise ValidationError("Los parámetros tienen que ser un DTO")

        sobrantes = set(parametros) - set(self.parametros)
        if sobrantes:
            raise ValidationError(
                f"parametros que no existen {[sobrante + ' ' for sobrante in sobrantes]}"
            )

        if not parametros and self.parametros:
            raise ValidationError(f"{self.texto}: faltan parametros")

        for clave, obligatorio in self.parametros.items():
            valor = parametros.get(clave)
            if not valor:
                if obligatorio:
                    raise ValidationError(f"{self.texto}: falta {clave}")
                continue
            if type(valor) is not int or valor < 0:
                raise ValidationError(f"{clave} tiene que ser un entero positivo")

    def describir(self, parametros):
        return self.texto

    def avance(self, parametros, inscripcion, grado):
        return None

    def desde(self, inscripcion):
        ultimo = inscripcion.usuario.historial_grados.filter(
            grado__disciplina=inscripcion.disciplina
        ).last()
        return ultimo.fecha


class Tiempo(Requisito):
    texto = "Tiempo en el grado anterior"
    parametros = {"meses": True}
    etiquetas = {"meses": "Meses mínimos en el grado anterior"}

    def meses(self, inscripcion):
        desde = self.desde(inscripcion)
        hoy = timezone.localdate()
        meses = (hoy.year - desde.year) * 12 + hoy.month - desde.month
        if hoy.day < desde.day:
            meses -= 1
        return meses

    def describir(self, parametros):
        return f"Al menos {parametros['meses']} meses en el grado anterior"

    def avance(self, parametros, inscripcion, grado):
        return {
            "actual": self.meses(inscripcion),
            "meta": parametros["meses"],
            "unidad": "meses",
        }

    def cumple(self, parametros, inscripcion, grado):
        return self.meses(inscripcion) >= parametros["meses"]


class Edad(Requisito):
    texto = "Edad"
    parametros = {"minima": False, "maxima": False}
    etiquetas = {"minima": "Edad mínima", "maxima": "Edad máxima"}

    def validar(self, parametros):
        super().validar(parametros)
        minima = parametros.get("minima")
        maxima = parametros.get("maxima")
        if minima is not None and maxima is not None and minima > maxima:
            raise ValidationError("La edad minima no puede ser mayor a la maxima")

    def describir(self, parametros):
        minima = parametros.get("minima")
        maxima = parametros.get("maxima")
        if minima and maxima:
            return f"Edad entre {minima} y {maxima} años"
        if minima:
            return f"Al menos {minima} años"
        return f"Hasta {maxima} años"

    def cumple(self, parametros, inscripcion, grado):
        perfil = Perfil.objects.filter(usuario=inscripcion.usuario).first()
        if not perfil or not perfil.fecha_nacimiento:
            return False
        nacimiento = perfil.fecha_nacimiento
        hoy = timezone.localdate()
        edad = hoy.year - nacimiento.year
        if (hoy.month, hoy.day) < (nacimiento.month, nacimiento.day):
            edad -= 1
        minima = parametros.get("minima", 0)
        maxima = parametros.get("maxima", 130)
        return minima <= edad <= maxima


class Licencias(Requisito):
    texto = "Licencias federativas"
    parametros = {"consecutivas": False, "alternas": False}
    etiquetas = {"consecutivas": "Años seguidos", "alternas": "Años en total"}

    def describir(self, parametros):
        partes = []
        if parametros.get("consecutivas"):
            partes.append(f"{parametros['consecutivas']} años seguidos")
        if parametros.get("alternas"):
            partes.append(f"{parametros['alternas']} años en total")
        return f"Licencia federativa: {' y '.join(partes)}"

    def cumple(self, parametros, inscripcion, grado):
        anios = set(
            inscripcion.usuario.licencias.filter(
                arte=inscripcion.disciplina.arte
            ).values_list("anio", flat=True)
        )
        seguidas = 0
        while timezone.localdate().year - seguidas in anios:
            seguidas += 1
        alternas = parametros.get("alternas", 0)
        consecutivas = parametros.get("consecutivas", 0)
        return len(anios) >= alternas and seguidas >= consecutivas


class Temario(Requisito):
    texto = "Objetivos superados"
    parametros = {"porcentaje": True}
    etiquetas = {"porcentaje": "Porcentaje de objetivos superados"}

    def validar(self, parametros):
        super().validar(parametros)
        if parametros["porcentaje"] > 100:
            raise ValidationError("El porcetaje no puede pasar de 100")

    def superados(self, inscripcion, grado):
        return set(
            inscripcion.usuario.progresos.filter(
                estado="superado", objetivo__grado=grado
            ).values_list("objetivo_id", flat=True)
        )

    def describir(self, parametros):
        return f"{parametros['porcentaje']} % de los objetivos y todos los obligatorios"

    def avance(self, parametros, inscripcion, grado):
        total = grado.objetivos.count()
        porcentaje = 100
        if total > 0:
            porcentaje = len(self.superados(inscripcion, grado)) * 100 // total
        return {"actual": porcentaje, "meta": parametros["porcentaje"], "unidad": "%"}

    def cumple(self, parametros, inscripcion, grado):
        objetivos = grado.objetivos.all()
        superados = self.superados(inscripcion, grado)
        if any(o.obligatorio and o.id not in superados for o in objetivos):
            return False
        return len(superados) * 100 >= parametros["porcentaje"] * len(objetivos)


class Asistencia(Requisito):
    texto = "Asistencia"
    parametros = {"clases": True}
    etiquetas = {"clases": "Clases mínimas desde el último grado"}

    def clases(self, inscripcion):
        return inscripcion.usuario.asistencias.filter(
            clase__disciplina=inscripcion.disciplina,
            fecha_hora__date__gte=self.desde(inscripcion),
        ).count()

    def describir(self, parametros):
        return f"Al menos {parametros['clases']} clases desde el último grado"

    def avance(self, parametros, inscripcion, grado):
        return {
            "actual": self.clases(inscripcion),
            "meta": parametros["clases"],
            "unidad": "clases",
        }

    def cumple(self, parametros, inscripcion, grado):
        return self.clases(inscripcion) >= parametros["clases"]


class Participacion(Requisito):
    texto = "Combates disputados"
    parametros = {"combates": True}
    etiquetas = {"combates": "Combates mínimos"}

    def combates(self, inscripcion):
        usuario = inscripcion.usuario
        gimnasio_id = inscripcion.disciplina.gimnasio_id
        como_rojo = usuario.combates_rojo.filter(
            gimnasio_id=gimnasio_id, ganador__isnull=False
        ).count()
        como_azul = usuario.combates_azul.filter(
            gimnasio_id=gimnasio_id, ganador__isnull=False
        ).count()
        return como_rojo + como_azul

    def describir(self, parametros):
        combates = parametros["combates"]
        if combates == 1:
            return "Al menos 1 combate disputado"
        return f"Al menos {combates} combates disputados"

    def avance(self, parametros, inscripcion, grado):
        return {
            "actual": self.combates(inscripcion),
            "meta": parametros["combates"],
            "unidad": "combates",
        }

    def cumple(self, parametros, inscripcion, grado):
        return self.combates(inscripcion) >= parametros["combates"]


class Aprobacion(Requisito):
    texto = "Visto bueno del entrenador"

    def cumple(self, parametros, inscripcion, grado):
        return inscripcion.usuario.vistos_buenos.filter(grado=grado).exists()


TIPOS = {
    "tiempo": Tiempo(),
    "edad": Edad(),
    "licencias": Licencias(),
    "temario": Temario(),
    "asistencia": Asistencia(),
    "participacion": Participacion(),
    "aprobacion": Aprobacion(),
}
OPCIONES = [(tipo, requisito.texto) for tipo, requisito in TIPOS.items()]

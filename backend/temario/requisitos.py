# En la bd se guarda el requisito pero su valor puede ser distinto dependiento del requisito.
# Lo guardo en formato JSON para poder guardar cualquier tipo de dato. Pero no se puede meter cualquier
# cosa. Aqui se ponen los limites de lo que puede contener ese JSON para tenerlo controlado.

from django.utils import timezone

from cuentas.models import Perfil
from django.core.exceptions import ValidationError


class Requisito:
    texto = ""
    parametros = {}

    def validar(self, parametros):
        if not isinstance(parametros, dict):
            raise ValidationError("Los parámetros tienen que ser un DTO")

        sobrantes = set(parametros) - set(self.parametros)
        if sobrantes:
            raise ValidationError(
                f"parametros que no existen {[sobrante + ' ' for sobrante in sobrantes]}"
            )

        if not parametros:
            raise ValidationError(f"{self.texto}: faltan parametros")

        for clave, obligatorio in self.parametros.items():
            valor = parametros.get(clave)
            if not valor:
                if obligatorio:
                    raise ValidationError(f"{self.texto}: falta {clave}")
                continue
            if type(valor) is not int or valor < 0:
                raise ValidationError(f"{clave} tiene que ser un entero positivo")


class Tiempo(Requisito):
    texto = "Tiempo en el grado anterior"
    parametros = {"meses": True}

    def cumple(self, parametros, inscripcion, grado):
        desde = (
            inscripcion.usuario.historial_grados.filter(
                grado__disciplina=inscripcion.disciplina
            )
            .last()
            .fecha
        )
        hoy = timezone.localdate()
        meses = (hoy.year - desde.year) * 12 + hoy.month - desde.month
        if hoy.day < desde.day:
            meses -= 1
        return meses >= parametros["meses"]


class Edad(Requisito):
    texto = "Edad"
    parametros = {"minima": False, "maxima": False}

    def validar(self, parametros):
        super().validar(parametros)
        minima = parametros.get("minima")
        maxima = parametros.get("maxima")
        if minima is not None and maxima is not None and minima > maxima:
            raise ValidationError("La edad minima no puede ser mayor a la maxima")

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

    def validar(self, parametros):
        super().validar(parametros)
        if parametros["porcentaje"] > 100:
            raise ValidationError("El porcetaje no puede pasar de 100")

    def cumple(self, parametros, inscripcion, grado):
        objetivos = grado.objetivos.all()
        superados = set(
            inscripcion.usuario.progresos.filter(
                estado="superado", objetivo__grado=grado
            ).values_list("objetivo_id", flat=True)
        )
        if any(o.obligatorio and o.id not in superados for o in objetivos):
            return False
        return len(superados) * 100 >= parametros["porcentaje"] * len(objetivos)


TIPOS = {
    "tiempo": Tiempo(),
    "edad": Edad(),
    "licencias": Licencias(),
    "temario": Temario(),
}
OPCIONES = [(tipo, requisito.texto) for tipo, requisito in TIPOS.items()]

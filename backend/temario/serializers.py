from django.core.exceptions import ValidationError
from rest_framework import serializers
from cuentas.serializers import UsuarioSerializer

from .models import *
from .requisitos import TIPOS


class ArteMarcialSerializer(serializers.ModelSerializer):
    class Meta:
        model = ArteMarcial
        fields = ["id", "nombre"]


class RequisitoSerializer(serializers.ModelSerializer):
    class Meta:
        model = Requisito
        fields = ["id", "tipo", "parametros"]

    def validate(self, datos):
        try:
            TIPOS[datos["tipo"]].validar(datos.get("parametros", {}))
        except ValidationError as error:
            raise serializers.ValidationError({"parametros": error.messages})
        return datos


class ObjetivoSerializer(serializers.ModelSerializer):
    class Meta:
        model = Objetivo
        fields = [
            "id",
            "bloque",
            "titulo",
            "descripcion",
            "video",
            "obligatorio",
            "orden",
        ]

    def validate_bloque(self, bloque):
        if bloque.disciplina_id != self.context["disciplina"].id:
            raise serializers.ValidationError(
                "El bloque tiene que ser de la misma disciplina"
            )
        return bloque


class GradoSerializer(serializers.ModelSerializer):
    requisitos = RequisitoSerializer(many=True, read_only=True)
    objetivos = ObjetivoSerializer(many=True, read_only=True)

    class Meta:
        model = Grado
        fields = [
            "id",
            "padre",
            "nombre",
            "color",
            "color_secundario",
            "orden",
            "nivel",
            "tipo_ascenso",
            "requisitos",
            "objetivos",
        ]

    def validate_padre(self, padre):
        if padre and padre.disciplina_id != self.context["disciplina"].id:
            raise serializers.ValidationError(
                "El grado padre tiene que ser de la misma disciplina"
            )
        return padre


class BloqueSerializer(serializers.ModelSerializer):
    class Meta:
        model = Bloque
        fields = ["id", "nombre", "orden"]


class DisciplinaSerializer(serializers.ModelSerializer):
    arte_nombre = serializers.CharField(source="arte.nombre", read_only=True)

    class Meta:
        model = Disciplina
        fields = ["id", "nombre", "arte", "arte_nombre"]


class TemarioSerializer(serializers.ModelSerializer):
    arte_nombre = serializers.CharField(source="arte.nombre", read_only=True)
    bloques = BloqueSerializer(many=True, read_only=True)
    grados = GradoSerializer(many=True, read_only=True)

    class Meta:
        model = Disciplina
        fields = ["id", "nombre", "arte", "arte_nombre", "bloques", "grados"]


class DisciplinaAlumnoSerializer(serializers.ModelSerializer):
    usuario = UsuarioSerializer(read_only=True)
    grado = serializers.SerializerMethodField()

    class Meta:
        model = DisciplinaAlumno
        fields = ["id", "usuario", "grado", "fecha_alta"]

    def get_grado(self, obj):
        grado = obj.grado_actual()
        return {"id": grado.id, "nombre": grado.nombre, "color": grado.color}


class ProgresoSerializer(serializers.ModelSerializer):
    class Meta:
        model = Progreso
        fields = ["estado", "nota"]
        extra_kwargs = {"estado": {"required": True}}

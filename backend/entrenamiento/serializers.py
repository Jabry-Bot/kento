from django.utils import timezone
from gimnasios.models import Membresia
from rest_framework import serializers

from .models import *


class DatosClaseSerializer(serializers.ModelSerializer):
    disciplina_nombre = serializers.CharField(
        source="disciplina.nombre", read_only=True
    )
    sala_nombre = serializers.CharField(
        source="sala.nombre", read_only=True, default=None
    )
    entrenador_nombre = serializers.CharField(
        source="entrenador.first_name", read_only=True, default=None
    )

    def validate_disciplina(self, disciplina):
        if disciplina.gimnasio_id != self.context["gimnasio_id"]:
            raise serializers.ValidationError("Esta disciplina no es de este gimnasio")
        return disciplina

    def validate_sala(self, sala):
        if sala and sala.gimnasio_id != self.context["gimnasio_id"]:
            raise serializers.ValidationError("Esta sala no es de este gimnasio")
        return sala

    def validate_entrenador(self, entrenador):
        if (
            entrenador
            and not Membresia.objects.filter(
                usuario=entrenador,
                gimnasio_id=self.context["gimnasio_id"],
                rol__in=["propietario", "entrenador"],
                active=True,
            ).exists()
        ):
            raise serializers.ValidationError("No es entrenador de este gimnasio")
        return entrenador

    def validate(self, datos):
        if datos["hora_fin"] <= datos["hora_inicio"]:
            raise serializers.ValidationError(
                "La clase tiene que acabar después de empezar"
            )
        return datos


class HorarioSerializer(DatosClaseSerializer):
    class Meta:
        model = Horario
        fields = [
            "id",
            "disciplina",
            "disciplina_nombre",
            "sala",
            "sala_nombre",
            "entrenador",
            "entrenador_nombre",
            "dia_semana",
            "hora_inicio",
            "hora_fin",
            "grupo",
            "desde",
            "hasta",
        ]

    def validate(self, datos):
        datos = super().validate(datos)
        if datos["hasta"] < datos["desde"]:
            raise serializers.ValidationError("La fecha final es anterior a la inicial")
        if (datos["hasta"] - datos["desde"]).days > 366:
            raise serializers.ValidationError(
                "Un horario puede durar como mucho un año"
            )
        return datos


class ClaseSerializer(DatosClaseSerializer):
    abierta = serializers.BooleanField(read_only=True)

    class Meta:
        model = Clase
        fields = [
            "id",
            "disciplina",
            "disciplina_nombre",
            "sala",
            "sala_nombre",
            "entrenador",
            "entrenador_nombre",
            "horario",
            "fecha",
            "hora_inicio",
            "hora_fin",
            "grupo",
            "cancelada",
            "abierta",
        ]
        read_only_fields = ["horario", "cancelada"]

    def validate_fecha(self, fecha):
        if fecha < timezone.localdate():
            raise serializers.ValidationError(
                "No se puede crear una clase en el pasado"
            )
        return fecha

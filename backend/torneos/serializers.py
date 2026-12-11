from datetime import date, datetime, timedelta

from django.utils import timezone
from rest_framework import serializers

from .models import *


class FranjaSerializer(serializers.ModelSerializer):
    class Meta:
        model = Franja
        fields = ["id", "dia_semana", "hora_inicio", "hora_fin", "salas"]

    def validate(self, datos):
        torneo = self.context["torneo"]
        duracion = timedelta(minutes=self.context["duracion"])
        hoy = date.today()
        inicio = datetime.combine(hoy, datos["hora_inicio"])
        fin = datetime.combine(hoy, datos["hora_fin"])
        if fin - inicio < duracion:
            raise serializers.ValidationError(
                {"hora_fin": "En una de las franjas no cabe ni un combate"}
            )
        for sala in datos.get("salas", []):
            if sala.gimnasio_id != torneo.gimnasio_id:
                raise serializers.ValidationError({"salas": "Esa sala no es de este gimnasio"})
        return datos


class TorneoSerializer(serializers.ModelSerializer):
    franjas = FranjaSerializer(many=True, read_only=True)
    combates_por_semana = serializers.ReadOnlyField()

    class Meta:
        model = Torneo
        fields = [
            "id",
            "nombre",
            "fecha",
            "lugar",
            "arte",
            "disciplinas",
            "estado",
            "margen_peso",
            "max_categoria",
            "duracion_combate",
            "franjas",
            "combates_por_semana",
        ]
        read_only_fields = ["estado", "duracion_combate"]
        extra_kwargs = {"max_categoria": {"min_value": 2}}

    def validate(self, datos):
        arte = datos.get("arte") or self.instance.arte
        disciplinas = datos.get("disciplinas")
        if disciplinas is None:
            disciplinas = self.instance.disciplinas.all()
        for disciplina in disciplinas:
            if disciplina.gimnasio_id != self.context["gimnasio_id"]:
                raise serializers.ValidationError(
                    {"disciplinas": "Esa disciplina no es de este gimnasio"}
                )
            compatible = disciplina.arte.predecesor.filter(id=arte.id).exists()
            if disciplina.arte != arte and not compatible:
                raise serializers.ValidationError(
                    {"disciplinas": f"{disciplina.nombre} no puede competir en {arte}"}
                )
        return datos


class HorarioSerializer(serializers.ModelSerializer):
    class Meta:
        model = Torneo
        fields = ["duracion_combate"]
        extra_kwargs = {"duracion_combate": {"min_value": 1}}


class InscripcionSerializer(serializers.ModelSerializer):
    nombre = serializers.CharField(source="usuario.get_full_name", read_only=True)
    grado = serializers.CharField(source="grado.nombre", default="", read_only=True)

    class Meta:
        model = Inscripcion
        fields = [
            "id",
            "usuario",
            "nombre",
            "grado",
            "peso",
            "edad",
            "sexo",
            "estado",
            "categoria",
        ]
        read_only_fields = ["usuario"]


class CombateSerializer(serializers.ModelSerializer):
    rojo_nombre = serializers.CharField(
        source="rojo.get_full_name", default="", read_only=True
    )
    azul_nombre = serializers.CharField(
        source="azul.get_full_name", default="", read_only=True
    )
    sala_nombre = serializers.CharField(source="sala.nombre", default="", read_only=True)

    class Meta:
        model = Combate
        fields = [
            "id",
            "fecha",
            "sala",
            "sala_nombre",
            "ronda",
            "posicion",
            "rojo",
            "azul",
            "rojo_nombre",
            "azul_nombre",
            "ganador",
            "metodo",
            "marcador",
        ]


class CategoriaSerializer(serializers.ModelSerializer):
    combates = CombateSerializer(many=True, read_only=True)
    podio = serializers.ReadOnlyField()

    class Meta:
        model = Categoria
        fields = ["id", "nombre", "combates", "podio"]


class ProgramacionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Combate
        fields = ["fecha", "sala"]
        extra_kwargs = {"fecha": {"required": True, "allow_null": False}}

    def validate(self, datos):
        torneo = self.instance.categoria.torneo
        fecha = datos["fecha"]
        sala = datos.get("sala")
        if timezone.localtime(fecha).date() < torneo.fecha:
            raise serializers.ValidationError(
                {"fecha": "No puede ser antes del día del torneo"}
            )
        if sala and sala.gimnasio_id != torneo.gimnasio_id:
            raise serializers.ValidationError({"sala": "Esa sala no es de este gimnasio"})
        ocupada = Combate.objects.filter(sala=sala, fecha=fecha).exclude(
            id=self.instance.id
        )
        if sala and ocupada.exists():
            raise serializers.ValidationError(
                {"sala": "Esa sala ya tiene un combate a esa hora"}
            )
        return datos


class ResultadoSerializer(serializers.Serializer):
    ganador = serializers.IntegerField()
    metodo = serializers.ChoiceField(choices=METODOS_VICTORIA)
    marcador = serializers.CharField(max_length=20, required=False, allow_blank=True)


class NuevoCombateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Combate
        fields = ["rojo", "azul", "fecha", "sala"]
        extra_kwargs = {
            "rojo": {"required": True, "allow_null": False},
            "azul": {"required": True, "allow_null": False},
        }

    def validate(self, datos):
        gimnasio_id = self.context["gimnasio_id"]
        if datos["rojo"] == datos["azul"]:
            raise serializers.ValidationError({"azul": "Elige dos alumnos distintos"})
        for lado in ("rojo", "azul"):
            miembro = datos[lado].membresias.filter(gimnasio_id=gimnasio_id, active=True)
            if not miembro.exists():
                raise serializers.ValidationError({lado: "No es de este gimnasio"})
        sala = datos.get("sala")
        if sala and sala.gimnasio_id != gimnasio_id:
            raise serializers.ValidationError({"sala": "Esa sala no es de este gimnasio"})
        return datos


class FechaCombateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Combate
        fields = ["fecha", "sala"]
        extra_kwargs = {"fecha": {"required": True, "allow_null": False}}

    def validate_sala(self, sala):
        if sala and sala.gimnasio_id != self.instance.gimnasio_id:
            raise serializers.ValidationError("Esa sala no es de este gimnasio")
        return sala


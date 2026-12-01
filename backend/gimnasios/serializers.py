from cuentas.models import Perfil
from cuentas.serializers import UsuarioSerializer
from rest_framework import serializers

from .models import *


class GimnasioSerializer(serializers.ModelSerializer):
    class Meta:
        model = Gimnasio
        fields = ["id", "nombre", "ciudad", "logo", "estado"]
        read_only_fields = ["estado"]

    def validate_logo(self, logo):
        if logo.size > 10 * 1024 * 1024:
            raise serializers.ValidationError("El logo no puede pasar de 10 MB")
        return logo


class MembresiaSerializer(serializers.ModelSerializer):
    gimnasio = GimnasioSerializer(read_only=True)

    class Meta:
        model = Membresia
        fields = ["id", "rol", "gimnasio"]


class InvitacionSerializer(serializers.ModelSerializer):
    invitado = UsuarioSerializer(read_only=True)

    class Meta:
        model = Invitacion
        fields = ["id", "email", "rol", "estado", "caduca", "invitado"]
        read_only_fields = ["estado", "caduca"]


class MiembroSerializer(serializers.ModelSerializer):
    usuario = UsuarioSerializer(read_only=True)
    ficha = serializers.SerializerMethodField()

    class Meta:
        model = Membresia
        fields = ["id", "rol", "fecha_alta", "usuario", "ficha"]

    def get_ficha(self, obj):
        perfil = Perfil.objects.filter(usuario=obj.usuario).first()
        if not perfil:
            return {"edad": None, "sexo": "", "peso": None}
        return {"edad": perfil.edad, "sexo": perfil.sexo, "peso": perfil.peso}


class AmonestacionSerializer(serializers.ModelSerializer):
    alumno_nombre = serializers.CharField(source="alumno.get_full_name", read_only=True)
    autor_nombre = serializers.CharField(source="autor.get_full_name", read_only=True)

    class Meta:
        model = Amonestacion
        fields = [
            "id",
            "alumno",
            "alumno_nombre",
            "autor",
            "autor_nombre",
            "motivo",
            "gravedad",
            "fecha",
        ]


class AvisoSerializer(serializers.Serializer):
    titulo = serializers.CharField(max_length=100)
    texto = serializers.CharField(max_length=255, required=False, allow_blank=True)
    alumno = serializers.IntegerField(required=False)


class SalaSerializer(serializers.ModelSerializer):
    class Meta:
        model = Sala
        fields = ["id", "nombre"]


class RiesgoSerializer(serializers.ModelSerializer):
    usuario = UsuarioSerializer(source="membresia.usuario", read_only=True)
    ultima_clase = serializers.SerializerMethodField()
    cinturon = serializers.SerializerMethodField()

    class Meta:
        model = RiesgoAlumno
        fields = ["usuario", "puntuacion", "nivel", "motivos", "ultima_clase", "cinturon"]

    def get_ultima_clase(self, obj):
        dias = obj.membresia.dias_de_clase()
        return dias[-1] if dias else None

    def get_cinturon(self, obj):
        membresia = obj.membresia
        inscripcion = membresia.usuario.disciplinas.filter(
            active=True, disciplina__gimnasio=membresia.gimnasio
        ).first()
        if not inscripcion:
            return None
        grado = inscripcion.grado_actual()
        return {
            "disciplina": inscripcion.disciplina_id,
            "nombre": grado.nombre,
            "color": grado.color,
        }

from urllib.parse import parse_qs

from channels.db import database_sync_to_async
from channels.generic.websocket import AsyncJsonWebsocketConsumer
from rest_framework_simplejwt.authentication import JWTAuthentication
from rest_framework_simplejwt.exceptions import AuthenticationFailed, InvalidToken


@database_sync_to_async
def buscar_usuario(token):
    autenticacion = JWTAuthentication()
    try:
        token_valido = autenticacion.get_validated_token(token)
        return autenticacion.get_user(token_valido)
    except (InvalidToken, AuthenticationFailed):
        return None


class NotificacionesConsumer(AsyncJsonWebsocketConsumer):
    async def connect(self):
        texto = self.scope["query_string"].decode()
        parametros = parse_qs(texto)
        token = parametros.get("token", [""])[0]
        usuario = await buscar_usuario(token)
        if usuario is None:
            await self.close()
            return

        self.grupo = f"usuario_{usuario.id}"
        await self.channel_layer.group_add(self.grupo, self.channel_name)
        await self.accept()

    async def disconnect(self, code):
        if hasattr(self, "grupo"):
            await self.channel_layer.group_discard(self.grupo, self.channel_name)

    async def notificacion(self, evento):
        await self.send_json(evento["datos"])

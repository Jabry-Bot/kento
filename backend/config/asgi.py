import os

from django.core.asgi import get_asgi_application

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")
django_asgi = get_asgi_application()

from channels.routing import ProtocolTypeRouter, URLRouter
from channels.security.websocket import OriginValidator
from django.conf import settings
from django.urls import path

from notificaciones.consumers import NotificacionesConsumer

application = ProtocolTypeRouter(
    {
        "http": django_asgi,
        "websocket": OriginValidator(
            URLRouter([path("ws/notificaciones/", NotificacionesConsumer.as_asgi())]),
            settings.CORS_ALLOWED_ORIGINS,
        ),
    }
)

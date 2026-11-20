from rest_framework.permissions import SAFE_METHODS, BasePermission

from .models import Membresia


def get_membresia(request, view):
    if not request.user.is_authenticated:
        return None
    gimnasio_id = view.kwargs.get("gimnasio_id")
    return Membresia.objects.filter(
        usuario=request.user,
        gimnasio_id=gimnasio_id,
        gimnasio__estado="activo",
        active=True,
    ).first()


class EsMiembro(BasePermission):
    message = "No perteneces a este gimansio"
    roles = ("propietario", "entrenador", "alumno")

    def has_permission(self, request, view):
        membresia = get_membresia(request, view)

        if membresia is None or membresia.rol not in self.roles:
            return False

        request.membresia = membresia
        return True


class EsEntrenador(EsMiembro):
    message = "Solo los entrenadores pueden hacer esto"
    roles = ("propietario", "entrenador")


class EsPropietario(EsMiembro):
    message = "Solo el propietario puede hacer esto"
    roles = ("propietario",)


class EntrenadorEdita(EsMiembro):
    message = "Solo los entrenadores pueden cambiar esto"

    def has_permission(self, request, view):
        if not super().has_permission(request, view):
            return False
        return request.method in SAFE_METHODS or request.membresia.rol != "alumno"

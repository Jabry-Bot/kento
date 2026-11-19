from django.contrib import admin

from .models import *


@admin.register(Gimnasio)
class GimnasioAdmin(admin.ModelAdmin):
    list_display = ("nombre", "ciudad", "estado", "creado")
    list_editable = ("estado",)
    list_filter = ("estado",)


admin.site.register(Membresia)
admin.site.register(Invitacion)
admin.site.register(Amonestacion)

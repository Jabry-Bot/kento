import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { Button } from '@heroui/react'
import { acceder } from '../api/cliente'
import { PantallaAcceso } from '../components/PantallaAcceso'
import { useSesion } from '../stores/useSesion'

export const Invitacion = () => {
  const { codigo } = useParams()
  const estado = useSesion((sesion) => sesion.estado)
  const navigate = useNavigate()
  const [invitacion, setInvitacion] = useState(null)
  const [mensaje, setMensaje] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    const cargarInvitacion = async () => {
      const resp = await acceder(`/api/gimnasios/invitaciones/${codigo}/`)
      setInvitacion(resp.ok ? await resp.json() : false)
    }
    cargarInvitacion()
  }, [codigo])

  const unirse = async () => {
    if (estado !== 'autenticado') {
      navigate(`/login?siguiente=/invitacion/${codigo}/`)
      return
    }

    const resp = await acceder(`/api/gimnasios/invitaciones/${codigo}/unirse/`, {
      method: 'POST',
    })
    const datos = await resp.json()

    if (!resp.ok) {
      setError(datos.error ?? 'No te has podido unir')
      return
    }
    setMensaje(datos.mensaje)
  }

  if (invitacion === null) {
    return (
      <PantallaAcceso titulo="Invitación">
        <p className="text-tenue">Cargando...</p>
      </PantallaAcceso>
    )
  }
  if (invitacion === false) {
    return (
      <PantallaAcceso titulo="Invitación">
        <p className="text-tenue">Esta invitación no existe.</p>
      </PantallaAcceso>
    )
  }

  return (
    <PantallaAcceso titulo={invitacion.gimnasio.nombre}>
      <div className="flex flex-col gap-1">
        <p className="text-tinta">
          {invitacion.creador} te invita como <b>{invitacion.rol}</b>.
        </p>
        <p className="text-sm text-tenue">Para {invitacion.email}</p>
      </div>

      {mensaje ? (
        <p className="text-tinta">{mensaje}</p>
      ) : invitacion.active ? (
        <Button fullWidth onPress={unirse}>
          {estado === 'autenticado' ? 'Unirse' : 'Inicia sesión para unirte'}
        </Button>
      ) : (
        <p className="text-sm text-primario">
          Esta invitación ya no es válida. Pide otra a tu entrenador.
        </p>
      )}
      {error && <p className="text-sm text-primario">{error}</p>}
    </PantallaAcceso>
  )
}

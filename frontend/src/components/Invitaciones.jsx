import { useEffect, useState } from 'react'
import { Button, Card, Chip } from '@heroui/react'
import { acceder, primerError } from '../api/cliente'
import { useForm } from '../hooks/useForm'

export const Invitaciones = ({ gimnasioId, roles }) => {
  const [invitaciones, setInvitaciones] = useState([])
  const [error, setError] = useState(null)
  const { email, rol, formState, onInputChange, onResetForm } = useForm({
    email: '',
    rol: roles[0],
  })
  const ruta = `/api/gimnasios/${gimnasioId}/invitaciones/`

  useEffect(() => {
    const cargarInvitaciones = async () => {
      const resp = await acceder(ruta)
      setInvitaciones(await resp.json())
    }
    cargarInvitaciones()
  }, [ruta])

  const enviar = async (e) => {
    e.preventDefault()
    setError(null)

    const resp = await acceder(ruta, { method: 'POST', body: JSON.stringify(formState) })
    const datos = await resp.json()

    if (!resp.ok) {
      setError(primerError(datos))
      return
    }
    setInvitaciones([datos, ...invitaciones])
    onResetForm()
  }

  const responder = async (invitacion, estado) => {
    const opciones = estado
      ? { method: 'PATCH', body: JSON.stringify({ estado }) }
      : { method: 'DELETE' }
    const resp = await acceder(`${ruta}${invitacion.id}/`, opciones)

    if (!resp.ok) {
      setError(primerError(await resp.json()))
      return
    }
    setInvitaciones(invitaciones.filter((i) => i.id !== invitacion.id))
  }

  const visibles = invitaciones.filter((i) => roles.includes(i.rol))
  const pendientes = visibles.filter((i) => i.estado === 'pendiente')
  const enviadas = visibles.filter((i) => i.estado === 'enviada')

  return (
    <Card className="w-full">
      <Card.Content className="gap-6">
        {pendientes.length > 0 && (
          <div className="flex flex-col gap-2">
            <h2 className="subtitulo">Quieren unirse ({pendientes.length})</h2>
            <ul className="flex flex-col divide-y divide-borde">
              {pendientes.map((invitacion) => (
                <li key={invitacion.id} className="flex flex-col gap-2 py-3">
                  <div>
                    <p className="font-semibold text-tinta">
                      {invitacion.invitado.first_name} {invitacion.invitado.last_name}
                    </p>
                    <p className="text-sm text-tenue">{invitacion.email}</p>
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" onPress={() => responder(invitacion, 'aceptada')}>
                      Aceptar
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onPress={() => responder(invitacion, 'rechazada')}
                    >
                      Rechazar
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}

        <form onSubmit={enviar} className="flex flex-col gap-3">
          <h2 className="subtitulo">Invitar</h2>
          <label className="etiqueta">
            Email
            <input
              type="email"
              name="email"
              value={email}
              onChange={onInputChange}
              placeholder="persona@correo.com"
              required
              className="campo"
            />
          </label>
          {roles.length > 1 && (
            <label className="etiqueta">
              Rol
              <select name="rol" value={rol} onChange={onInputChange} className="campo">
                {roles.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </label>
          )}
          <Button type="submit">Enviar invitación</Button>
          {error && <p className="text-sm text-primario">{error}</p>}
        </form>

        {enviadas.length > 0 && (
          <div className="flex flex-col gap-2">
            <h3 className="text-sm font-bold text-tinta">Enviadas ({enviadas.length})</h3>
            <ul className="flex flex-col divide-y divide-borde">
              {enviadas.map((invitacion) => (
                <li key={invitacion.id} className="flex items-center gap-3 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm text-tinta">{invitacion.email}</p>
                    <p className="text-xs text-tenue">
                      Caduca el {new Date(invitacion.caduca).toLocaleDateString('es-ES')}
                    </p>
                  </div>
                  <Chip size="sm" variant="soft">
                    {invitacion.rol}
                  </Chip>
                  <Button size="sm" variant="ghost" onPress={() => responder(invitacion)}>
                    Anular
                  </Button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </Card.Content>
    </Card>
  )
}

import { useEffect, useState } from 'react'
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
    <section className="flex w-full max-w-sm flex-col gap-3">
      <h2 className="text-xl font-bold text-tinta">Invitaciones</h2>

      <form onSubmit={enviar} className="flex flex-col gap-2">
        <input
          type="email"
          name="email"
          value={email}
          onChange={onInputChange}
          placeholder="Email de la persona"
          required
          className="rounded border border-borde bg-superficie px-3 py-2"
        />
        <div className="flex gap-2">
          {roles.length > 1 && (
            <select
              name="rol"
              value={rol}
              onChange={onInputChange}
              className="flex-1 rounded border border-borde bg-superficie px-3 py-2"
            >
              {roles.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          )}
          <button className="rounded bg-primario px-4 py-2 text-white">Enviar</button>
        </div>
      </form>

      {error && <p className="text-primario">{error}</p>}

      {pendientes.length > 0 && <h3 className="font-bold text-tinta">Pendientes de aceptar</h3>}
      <ul className="flex flex-col gap-2">
        {pendientes.map((invitacion) => (
          <li
            key={invitacion.id}
            className="flex items-center gap-3 rounded border border-borde bg-superficie p-3"
          >
            <div className="flex-1">
              <p className="font-bold text-tinta">
                {invitacion.invitado.first_name} {invitacion.invitado.last_name}
              </p>
              <p className="text-tenue">
                {invitacion.email} - {invitacion.rol}
              </p>
            </div>
            <button
              onClick={() => responder(invitacion, 'aceptada')}
              className="text-primario underline"
            >
              Aceptar
            </button>
            <button
              onClick={() => responder(invitacion, 'rechazada')}
              className="text-tenue underline"
            >
              Rechazar
            </button>
          </li>
        ))}
      </ul>

      {enviadas.length > 0 && <h3 className="font-bold text-tinta">Enviadas</h3>}
      <ul className="flex flex-col gap-2">
        {enviadas.map((invitacion) => (
          <li
            key={invitacion.id}
            className="flex items-center gap-3 rounded border border-borde bg-superficie p-3"
          >
            <div className="flex-1">
              <p className="text-tinta">{invitacion.email}</p>
              <p className="text-tenue">
                {invitacion.rol} - caduca el{' '}
                {new Date(invitacion.caduca).toLocaleDateString('es-ES')}
              </p>
            </div>
            <button onClick={() => responder(invitacion)} className="text-primario underline">
              Anular
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

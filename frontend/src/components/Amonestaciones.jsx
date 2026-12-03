import { useEffect, useState } from 'react'
import { acceder, primerError } from '../api/cliente'
import { useForm } from '../hooks/useForm'

export const Amonestaciones = ({ gimnasioId, rol }) => {
  const [amonestaciones, setAmonestaciones] = useState([])
  const [alumnos, setAlumnos] = useState([])
  const [error, setError] = useState(null)
  const { alumno, motivo, gravedad, formState, onInputChange, onResetForm } = useForm({
    alumno: '',
    motivo: '',
    gravedad: 'leve',
  })
  const ruta = `/api/gimnasios/${gimnasioId}/`
  const esEntrenador = rol !== 'alumno'

  useEffect(() => {
    const cargar = async () => {
      const resp = await acceder(ruta + 'amonestaciones/')
      setAmonestaciones(await resp.json())

      if (esEntrenador) {
        const resp = await acceder(ruta + 'miembros/')
        const miembros = await resp.json()
        setAlumnos(miembros)
      }
    }
    cargar()
  }, [ruta, esEntrenador])

  const poner = async (e) => {
    e.preventDefault()
    setError(null)

    const resp = await acceder(ruta + 'amonestaciones/', {
      method: 'POST',
      body: JSON.stringify(formState),
    })
    const data = await resp.json()

    if (!resp.ok) {
      setError(primerError(data))
      return
    }

    setAmonestaciones([data, ...amonestaciones])
    onResetForm()
  }

  const borrar = async (amonestacion) => {
    if (!window.confirm('Esta a punto de quitar la amonestacion a ' + amonestacion.alumno_nombre))
      return
    const resp = await acceder(ruta + `amonestaciones/${amonestacion.id}/`, { method: 'DELETE' })
    if (resp.ok) setAmonestaciones(amonestaciones.filter((a) => a.id !== amonestacion.id))
  }

  return (
    <section className="tarjeta flex w-full flex-col gap-3">
      <h2 className="subtitulo">{esEntrenador ? 'Amonestaciones' : 'Mis amonestaciones'}</h2>

      {esEntrenador && (
        <form onSubmit={poner} className="flex flex-col gap-3">
          <label className="etiqueta">
            Alumno
            <select name="alumno" value={alumno} onChange={onInputChange} required className="campo">
              <option value="">Elige uno</option>
              {alumnos.map((m) => (
                <option key={m.id} value={m.usuario.id}>
                  {m.usuario.first_name} {m.usuario.last_name}
                </option>
              ))}
            </select>
          </label>
          <label className="etiqueta">
            Motivo
            <input
              name="motivo"
              value={motivo}
              onChange={onInputChange}
              maxLength={255}
              required
              className="campo"
            />
          </label>
          <div className="flex items-end gap-2">
            <label className="etiqueta flex-1">
              Gravedad
              <select name="gravedad" value={gravedad} onChange={onInputChange} className="campo">
                <option value="leve">Leve</option>
                <option value="grave">Grave</option>
              </select>
            </label>
            <button className="boton">Registrar</button>
          </div>
        </form>
      )}

      {error && <p className="text-sm text-primario">{error}</p>}

      {amonestaciones.length === 0 && <p className="text-sm text-tenue">No hay amonestaciones.</p>}

      <ul className="flex flex-col divide-y divide-borde">
        {amonestaciones.map((amonestacion) => (
          <li key={amonestacion.id} className="flex items-start gap-3 py-2.5">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                {esEntrenador && (
                  <span className="font-medium text-tinta">{amonestacion.alumno_nombre}</span>
                )}
                <span
                  className={`chapa ${
                    amonestacion.gravedad === 'grave'
                      ? 'bg-red-100 text-red-800'
                      : 'bg-fondo text-tenue'
                  }`}
                >
                  {amonestacion.gravedad === 'grave' ? 'Grave' : 'Leve'}
                </span>
              </div>
              <p className="text-sm text-tinta">{amonestacion.motivo}</p>
              <p className="text-xs text-tenue">
                {new Date(amonestacion.fecha).toLocaleDateString('es-ES')}
                {amonestacion.autor_nombre && ` · ${amonestacion.autor_nombre}`}
              </p>
            </div>
            {esEntrenador && (
              <button
                onClick={() => borrar(amonestacion)}
                className="text-sm font-medium text-tenue hover:text-primario"
              >
                Quitar
              </button>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}

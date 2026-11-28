import { useEffect, useState } from 'react'
import { useParams } from 'react-router'
import { acceder, primerError } from '../api/cliente'

export const Progreso = () => {
  const { gimnasioId, disciplinaId, usuarioId } = useParams()
  const [rol, setRol] = useState(null)
  const [progreso, setProgreso] = useState(null)
  const [error, setError] = useState(null)
  const [cambios, setCambios] = useState(0)
  const ruta = `/api/gimnasios/${gimnasioId}/temario/disciplinas/${disciplinaId}/alumnos/${usuarioId}/`

  useEffect(() => {
    const cargar = async () => {
      const respGimnasio = await acceder(`/api/gimnasios/${gimnasioId}/`)
      setRol((await respGimnasio.json()).rol)
      const resp = await acceder(ruta)
      setProgreso(resp.ok ? await resp.json() : false)
    }
    cargar()
  }, [gimnasioId, ruta, cambios])

  if (progreso === null) return <p className="p-6 text-tenue">Cargando...</p>
  if (progreso === false) return <p className="p-6 text-tenue">No se puede ver este progreso</p>

  const esEntrenador = rol && rol !== 'alumno'

  const evaluar = async (objetivo, cambio) => {
    const resp = await acceder(`${ruta}objetivos/${objetivo.id}/`, {
      method: 'PUT',
      body: JSON.stringify({ estado: objetivo.estado, nota: objetivo.nota, ...cambio }),
    })
    if (!resp.ok) {
      setError(primerError(await resp.json()))
      return
    }
    setError(null)
    setCambios(cambios + 1)
  }

  const anotar = (objetivo) => {
    const nota = window.prompt('Nota para el alumno', objetivo.nota)
    if (nota !== null) evaluar(objetivo, { nota })
  }

  const ascender = async () => {
    if (!window.confirm(`¿Subir a ${progreso.siguiente}?`)) return
    const resp = await acceder(`${ruta}ascender/`, { method: 'POST' })
    if (!resp.ok) {
      setError(primerError(await resp.json()))
      return
    }
    setError(null)
    setCambios(cambios + 1)
  }

  return (
    <>
      <h1 className="text-2xl font-bold text-tinta">
        {progreso.grado}
        {progreso.siguiente && ` -> ${progreso.siguiente}`}
      </h1>
      {!progreso.siguiente && <p className="text-tenue">Ya esta en el ultimo grado</p>}
      {progreso.listo && <p className="font-bold text-primario">Listo para subir de grado</p>}
      {esEntrenador && progreso.siguiente && progreso.tipo_ascenso !== 'examen_club' && (
        <button onClick={ascender} className="rounded bg-primario px-4 py-2 text-white">
          Subir a {progreso.siguiente}
        </button>
      )}
      {progreso.requisitos.length > 0 && (
        <section className="flex w-full max-w-md flex-col gap-1">
          <h2 className="text-xl font-bold text-tinta">Requisitos</h2>
          <ul className="flex flex-col gap-1">
            {progreso.requisitos.map((requisito) => (
              <li
                key={requisito.texto}
                className="rounded border border-borde bg-superficie px-3 py-2"
              >
                <span className="text-tinta">
                  {requisito.cumple ? 'Si' : 'No'} {requisito.texto}
                </span>
                <span className="text-tenue">
                  {' - '}
                  {Object.entries(requisito.parametros)
                    .map(([clave, valor]) => `${clave}: ${valor}`)
                    .join(', ')}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="flex w-full max-w-md flex-col gap-2">
        <h2 className="text-xl font-bold text-tinta">Objetivos</h2>
        <ul className="flex flex-col gap-2">
          {progreso.objetivos.map((objetivo) => (
            <li
              key={objetivo.id}
              className="flex flex-col gap-1 rounded border border-borde bg-superficie p-3"
            >
              <span className="text-tinta">
                {objetivo.titulo}
                {objetivo.obligatorio && ' *'}
              </span>
              <span className="text-tenue">{objetivo.bloque}</span>
              {objetivo.nota && <span className="text-tenue italic">{objetivo.nota}</span>}
              {esEntrenador ? (
                <div className="flex items-center gap-3">
                  <select
                    value={objetivo.estado}
                    onChange={(e) => evaluar(objetivo, { estado: e.target.value })}
                    className="rounded border border-borde bg-superficie px-2 py-1"
                  >
                    <option value="pendiente">Pendiente</option>
                    <option value="en_progreso">En progreso</option>
                    <option value="superado">Superado</option>
                  </select>
                  <button onClick={() => anotar(objetivo)} className="text-tenue underline">
                    Nota
                  </button>
                </div>
              ) : (
                <span className="text-primario">
                  {
                    { pendiente: 'Pendiente', en_progreso: 'En progreso', superado: 'Superado' }[
                      objetivo.estado
                    ]
                  }
                </span>
              )}
            </li>
          ))}
        </ul>
        {progreso.objetivos.length > 0 && <p className="text-tenue">* obligatorio</p>}
      </section>
      {error && <p className="text-primario">{error}</p>}
    </>
  )
}

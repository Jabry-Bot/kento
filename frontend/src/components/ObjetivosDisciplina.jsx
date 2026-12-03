import { useEffect, useState } from 'react'
import { acceder, primerError } from '../api/cliente'

const ESTADOS = {
  superado: { texto: 'Superado', color: 'bg-green-100 text-green-800' },
  en_progreso: { texto: 'En progreso', color: 'bg-amber-100 text-amber-800' },
  pendiente: { texto: 'Pendiente', color: 'bg-fondo text-tenue' },
}

export const ObjetivosDisciplina = ({ gimnasioId, disciplina, usuarioId, editable, alSubir }) => {
  const [progreso, setProgreso] = useState(null)
  const [error, setError] = useState(null)
  const [cambios, setCambios] = useState(0)
  const ruta = `/api/gimnasios/${gimnasioId}/temario/disciplinas/${disciplina.id}/alumnos/${usuarioId}/`

  useEffect(() => {
    const cargar = async () => {
      const resp = await acceder(ruta)
      if (resp.ok) setProgreso(await resp.json())
    }
    cargar()
  }, [ruta, cambios])

  if (!progreso) return null

  const enviar = async (url, opciones) => {
    const resp = await acceder(url, opciones)
    if (!resp.ok) {
      setError(primerError(await resp.json()))
      return false
    }
    setError(null)
    setCambios(cambios + 1)
    return true
  }

  const evaluar = (objetivo, cambio) =>
    enviar(`${ruta}objetivos/${objetivo.id}/`, {
      method: 'PUT',
      body: JSON.stringify({ estado: objetivo.estado, nota: objetivo.nota, ...cambio }),
    })

  const anotar = (objetivo) => {
    const nota = window.prompt('Nota para el alumno', objetivo.nota)
    if (nota !== null) evaluar(objetivo, { nota })
  }

  const ascender = async () => {
    if (!window.confirm(`¿Subir a ${progreso.siguiente}?`)) return
    if (await enviar(`${ruta}ascender/`, { method: 'POST' })) alSubir()
  }

  const superados = progreso.objetivos.filter((o) => o.estado === 'superado').length
  const total = progreso.objetivos.length
  const bloques = [...new Set(progreso.objetivos.map((o) => o.bloque))]
  const subirAMano = editable && progreso.siguiente && progreso.tipo_ascenso !== 'examen_club'

  return (
    <section className="tarjeta flex w-full flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="subtitulo">{disciplina.nombre}</h2>
          <p className="text-sm text-tenue">
            {progreso.siguiente
              ? `${progreso.grado} → ${progreso.siguiente}`
              : `${progreso.grado} · último grado`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {progreso.listo && (
            <span className="chapa bg-green-100 text-green-800">
              Listo para {progreso.siguiente}
            </span>
          )}
          {subirAMano && (
            <button onClick={ascender} className="boton py-1.5 text-sm">
              Subir a {progreso.siguiente}
            </button>
          )}
        </div>
      </div>

      {total > 0 && (
        <div className="flex flex-col gap-1">
          <div className="flex justify-between text-sm">
            <span className="text-tenue">Objetivos del siguiente grado</span>
            <span className="font-medium text-tinta">
              {superados} de {total}
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-fondo">
            <div
              className="h-full rounded-full bg-green-600"
              style={{ width: `${(superados * 100) / total}%` }}
            />
          </div>
        </div>
      )}

      {progreso.requisitos.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {progreso.requisitos.map((requisito) => (
            <li
              key={requisito.texto}
              className={`chapa ${
                requisito.cumple ? 'bg-green-100 text-green-800' : 'bg-fondo text-tenue'
              }`}
            >
              {requisito.cumple ? '✓' : '·'} {requisito.texto}
              {Object.keys(requisito.parametros).length > 0 &&
                ` (${Object.entries(requisito.parametros)
                  .map(([clave, valor]) => `${clave}: ${valor}`)
                  .join(', ')})`}
            </li>
          ))}
        </ul>
      )}

      {bloques.map((bloque) => (
        <div key={bloque} className="flex flex-col gap-1">
          <h3 className="text-xs font-bold tracking-wide text-tenue uppercase">{bloque}</h3>
          <ul className="flex flex-col divide-y divide-borde">
            {progreso.objetivos
              .filter((objetivo) => objetivo.bloque === bloque)
              .map((objetivo) => (
                <li key={objetivo.id} className="flex flex-wrap items-center gap-3 py-2">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-tinta">
                      {objetivo.titulo}
                      {objetivo.obligatorio && <span className="text-primario"> *</span>}
                    </p>
                    {objetivo.nota && (
                      <p className="text-xs text-tenue italic">{objetivo.nota}</p>
                    )}
                  </div>
                  {editable ? (
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => anotar(objetivo)}
                        className="text-xs font-medium text-tenue hover:text-primario"
                      >
                        Nota
                      </button>
                      <select
                        value={objetivo.estado}
                        onChange={(e) => evaluar(objetivo, { estado: e.target.value })}
                        className={`chapa cursor-pointer border-0 ${ESTADOS[objetivo.estado].color}`}
                      >
                        {Object.entries(ESTADOS).map(([valor, estado]) => (
                          <option key={valor} value={valor}>
                            {estado.texto}
                          </option>
                        ))}
                      </select>
                    </div>
                  ) : (
                    <span className={`chapa ${ESTADOS[objetivo.estado].color}`}>
                      {ESTADOS[objetivo.estado].texto}
                    </span>
                  )}
                </li>
              ))}
          </ul>
        </div>
      ))}
      {progreso.siguiente && total === 0 && (
        <p className="text-sm text-tenue">El siguiente grado todavía no tiene objetivos.</p>
      )}
      {error && <p className="text-sm text-primario">{error}</p>}
    </section>
  )
}

import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { acceder, primerError } from '../api/cliente'
import { FormularioHorario } from '../components/FormularioHorario'

const hoy = () => new Date().toLocaleDateString('sv')

const moverSemana = (fecha, semanas) => {
  const dia = new Date(fecha)
  dia.setUTCDate(dia.getUTCDate() + semanas * 7)
  return dia.toISOString().slice(0, 10)
}

const nombreDia = (fecha) =>
  new Date(fecha).toLocaleDateString('es', {
    weekday: 'long',
    day: 'numeric',
    month: 'numeric',
    timeZone: 'UTC',
  })

export const Horario = () => {
  const { gimnasioId } = useParams()
  const [rol, setRol] = useState(null)
  const [semana, setSemana] = useState(hoy())
  const [clases, setClases] = useState([])
  const [error, setError] = useState(null)
  const [cambios, setCambios] = useState(0)
  const ruta = `/api/gimnasios/${gimnasioId}/entrenamiento/clases/`

  useEffect(() => {
    const cargarRol = async () => {
      const resp = await acceder(`/api/gimnasios/${gimnasioId}/`)
      const datos = await resp.json()
      setRol(datos.rol)
    }
    cargarRol()
  }, [gimnasioId])

  useEffect(() => {
    const cargarClases = async () => {
      const resp = await acceder(`${ruta}?semana=${semana}`)
      setClases(await resp.json())
    }
    cargarClases()
  }, [ruta, semana, cambios])

  const cancelar = async (clase) => {
    if (!window.confirm(`¿Cancelar ${clase.disciplina_nombre} del ${nombreDia(clase.fecha)}?`))
      return

    const resp = await acceder(`${ruta}${clase.id}/cancelar/`, { method: 'POST' })
    const datos = await resp.json()

    if (!resp.ok) {
      setError(primerError(datos))
      return
    }
    setClases(clases.map((c) => (c.id === clase.id ? datos : c)))
    setError(null)
  }

  const esEntrenador = rol && rol !== 'alumno'

  return (
    <>
      <h1 className="text-2xl font-bold text-tinta">Horario</h1>

      <div className="flex items-center gap-4">
        <button
          onClick={() => setSemana(moverSemana(semana, -1))}
          className="text-primario underline"
        >
          Anterior
        </button>
        <button onClick={() => setSemana(hoy())} className="text-tenue underline">
          Esta semana
        </button>
        <button
          onClick={() => setSemana(moverSemana(semana, 1))}
          className="text-primario underline"
        >
          Siguiente
        </button>
      </div>

      {clases.length === 0 && <p className="text-tenue">No hay clases esta semana</p>}
      <ul className="flex w-full max-w-md flex-col gap-2">
        {clases.map((clase) => (
          <li
            key={clase.id}
            className="flex flex-col gap-1 rounded border border-borde bg-superficie p-3"
          >
            <span className={clase.cancelada ? 'text-tenue line-through' : 'text-tinta'}>
              <b className="capitalize">{nombreDia(clase.fecha)}</b> -{' '}
              {clase.hora_inicio.slice(0, 5)}-{clase.hora_fin.slice(0, 5)}
            </span>
            <span className="text-tenue">
              {clase.disciplina_nombre}
              {clase.grupo && ` - ${clase.grupo}`}
              {clase.sala_nombre && ` - ${clase.sala_nombre}`}
              {clase.cancelada && ' - Cancelada'}
            </span>
            {esEntrenador && !clase.cancelada && (
              <div className="flex gap-4">
                <Link
                  to={`/gimnasios/${gimnasioId}/clases/${clase.id}`}
                  className="text-primario underline"
                >
                  QR y lista
                </Link>
                <button onClick={() => cancelar(clase)} className="text-tenue underline">
                  Cancelar
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>
      {error && <p className="text-primario">{error}</p>}

      {esEntrenador && (
        <FormularioHorario gimnasioId={gimnasioId} alCrear={() => setCambios(cambios + 1)} />
      )}
    </>
  )
}

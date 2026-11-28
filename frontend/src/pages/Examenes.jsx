import { useEffect, useState } from 'react'
import { useParams } from 'react-router'
import { acceder } from '../api/cliente'
import { Convocatorias } from '../components/Convocatorias'
import { cuando } from '../utils/fecha'

const ESTADOS = { pendiente: 'Pendiente', aprobado: 'Aprobado', suspendido: 'Suspendido' }

const nota = (aprobado) => {
  if (aprobado === null) return 'Sin calificar'
  return aprobado ? 'Apto' : 'No apto'
}

export const Examenes = () => {
  const { gimnasioId } = useParams()
  const [rol, setRol] = useState(null)
  const [examenes, setExamenes] = useState([])
  const ruta = `/api/gimnasios/${gimnasioId}/temario/examenes/`

  useEffect(() => {
    const cargar = async () => {
      const respGimnasio = await acceder(`/api/gimnasios/${gimnasioId}/`)
      setRol((await respGimnasio.json()).rol)
      const resp = await acceder(ruta)
      setExamenes(resp.ok ? await resp.json() : [])
    }
    cargar()
  }, [gimnasioId, ruta])

  const confirmar = async (examen) => {
    const resp = await acceder(`${ruta}${examen.id}/confirmar/`, { method: 'POST' })
    if (!resp.ok) return
    const datos = await resp.json()
    setExamenes(examenes.map((e) => (e.id === datos.id ? datos : e)))
  }

  return (
    <>
      <h1 className="text-2xl font-bold text-tinta">Exámenes</h1>
      {rol && rol !== 'alumno' && <Convocatorias gimnasioId={gimnasioId} />}
      {rol === 'alumno' && examenes.length === 0 && (
        <p className="text-tenue">No tienes exámenes</p>
      )}

      {examenes.length > 0 && <h2 className="text-xl font-bold text-tinta">Mis exámenes</h2>}
      <ul className="flex w-full max-w-md flex-col gap-2">
        {examenes.map((examen) => (
          <li
            key={examen.id}
            className="flex flex-col gap-1 rounded border border-borde bg-superficie p-3"
          >
            <span className="text-tinta">
              <b>{examen.grado}</b> - {examen.disciplina}
            </span>
            <span className="text-tenue">
              {cuando(examen.fecha)}
              {examen.lugar && ` - ${examen.lugar}`}
            </span>
            <span className="text-primario">{ESTADOS[examen.estado]}</span>
            {examen.bloques.map((bloque) => (
              <span key={bloque.id} className="text-tenue">
                {bloque.nombre}: {nota(bloque.aprobado)}
              </span>
            ))}
            {examen.observacion && <span className="text-tenue italic">{examen.observacion}</span>}
            {examen.confirmado && <span className="text-tenue">Asistencia confirmada</span>}
            {!examen.confirmado && examen.estado === 'pendiente' && (
              <button onClick={() => confirmar(examen)} className="text-primario underline">
                Confirmar asistencia
              </button>
            )}
          </li>
        ))}
      </ul>
    </>
  )
}

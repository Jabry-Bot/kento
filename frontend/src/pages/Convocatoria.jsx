import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { acceder, primerError } from '../api/cliente'
import { cuando } from '../utils/fecha'

export const Convocatoria = () => {
  const { gimnasioId, convocatoriaId } = useParams()
  const navigate = useNavigate()
  const [datos, setDatos] = useState(null)
  const [error, setError] = useState(null)
  const [cambios, setCambios] = useState(0)
  const temario = `/api/gimnasios/${gimnasioId}/temario/`
  const ruta = `${temario}convocatorias/${convocatoriaId}/`

  useEffect(() => {
    const cargar = async () => {
      const resp = await acceder(ruta)
      setDatos(resp.ok ? await resp.json() : false)
    }
    cargar()
  }, [ruta, cambios])

  if (datos === null) return <p className="p-6 text-tenue">Cargando...</p>
  if (datos === false) return <p className="p-6 text-tenue">No se puede ver esta convocatoria</p>

  const enviar = async (url, method, cuerpo) => {
    const resp = await acceder(url, { method, body: JSON.stringify(cuerpo) })
    if (!resp.ok) {
      setError(primerError(await resp.json()))
      return
    }
    setError(null)
    setCambios(cambios + 1)
  }

  const inscribir = (candidato) => {
    const aviso = `A ${candidato.nombre} le falta: ${candidato.falta.join(', ')}. Puedes inscribirlo de todas formas.`
    if (candidato.falta.length > 0 && !window.confirm(aviso)) return
    enviar(`${ruta}examenes/`, 'POST', { usuario: candidato.usuario })
  }

  const calificar = (examen, bloque, aprobado) => {
    const observacion = aprobado
      ? examen.observacion
      : window.prompt('Observación para el alumno', examen.observacion)
    if (observacion === null) return
    enviar(`${temario}examenes/${examen.id}/resultados/`, 'PUT', {
      bloque: bloque.id,
      aprobado,
      observacion,
    })
  }

  const borrar = async () => {
    if (!window.confirm('¿Borrar la convocatoria?')) return
    const resp = await acceder(ruta, { method: 'DELETE' })
    if (resp.ok) navigate(`/gimnasios/${gimnasioId}/examenes`)
  }

  const boton = (activo) =>
    `rounded border border-borde px-3 py-1 ${activo ? 'bg-primario text-white' : 'bg-superficie text-tinta'}`

  return (
    <>
      <h1 className="text-2xl font-bold text-tinta">{cuando(datos.fecha)}</h1>
      {datos.lugar && <p className="text-tenue">{datos.lugar}</p>}

      <section className="flex w-full max-w-md flex-col gap-2">
        <h2 className="text-xl font-bold text-tinta">Inscritos ({datos.examenes.length})</h2>
        {datos.examenes.map((examen) => (
          <div
            key={examen.id}
            className="flex flex-col gap-1 rounded border border-borde bg-superficie p-3"
          >
            <span className="text-tinta">
              <b>{examen.nombre}</b> - {examen.grado}
            </span>
            <span className="text-tenue">
              {examen.confirmado ? 'Confirmado' : 'Sin confirmar'}
              {examen.estado !== 'pendiente' && ` - ${examen.estado}`}
            </span>
            {examen.bloques.map((bloque) => (
              <div key={bloque.id} className="flex items-center gap-2">
                <span className="flex-1 text-tinta">{bloque.nombre}</span>
                <button
                  onClick={() => calificar(examen, bloque, true)}
                  disabled={examen.estado === 'aprobado'}
                  className={boton(bloque.aprobado === true)}
                >
                  Apto
                </button>
                <button
                  onClick={() => calificar(examen, bloque, false)}
                  disabled={examen.estado === 'aprobado'}
                  className={boton(bloque.aprobado === false)}
                >
                  No apto
                </button>
              </div>
            ))}
            {examen.observacion && <span className="text-tenue italic">{examen.observacion}</span>}
          </div>
        ))}
      </section>

      <section className="flex w-full max-w-md flex-col gap-2">
        <h2 className="text-xl font-bold text-tinta">Candidatos</h2>
        {datos.candidatos.length === 0 && (
          <p className="text-tenue">No queda nadie por inscribir</p>
        )}
        {datos.candidatos.map((candidato) => (
          <div
            key={candidato.usuario}
            className="flex items-center gap-3 rounded border border-borde bg-superficie p-3"
          >
            <div className="flex flex-1 flex-col">
              <span className="text-tinta">
                {candidato.nombre} - {candidato.grado}
              </span>
              <span className="text-tenue">
                {candidato.falta.length === 0 ? 'Listo' : `Le falta: ${candidato.falta.join(', ')}`}
              </span>
            </div>
            <button onClick={() => inscribir(candidato)} className="text-primario underline">
              Inscribir
            </button>
          </div>
        ))}
      </section>

      {error && <p className="text-primario">{error}</p>}
      <button onClick={borrar} className="text-tenue underline">
        Borrar convocatoria
      </button>
    </>
  )
}

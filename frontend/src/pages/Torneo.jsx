import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { acceder, primerError } from '../api/cliente'
import { Cuadro } from '../components/Cuadro'
import { Inscrito } from '../components/Inscrito'
import { cuando, dia } from '../utils/fecha'
import { ESTADOS_TORNEO, SIGUIENTE_PASO } from '../utils/torneo'

export const Torneo = () => {
  const { gimnasioId, torneoId } = useParams()
  const navigate = useNavigate()
  const ruta = `/api/gimnasios/${gimnasioId}/torneos/${torneoId}/`
  const [rol, setRol] = useState(null)
  const [salas, setSalas] = useState([])
  const [torneo, setTorneo] = useState(null)
  const [cambios, setCambios] = useState(0)
  const [error, setError] = useState(null)

  useEffect(() => {
    const cargarGimnasio = async () => {
      const resp = await acceder(`/api/gimnasios/${gimnasioId}/`)
      const gimnasio = await resp.json()
      setRol(gimnasio.rol)
      if (gimnasio.rol === 'alumno') return
      const respSalas = await acceder(`/api/gimnasios/${gimnasioId}/salas/`)
      setSalas(await respSalas.json())
    }
    cargarGimnasio()
  }, [gimnasioId])

  useEffect(() => {
    const cargar = async () => {
      const resp = await acceder(ruta)
      setTorneo(resp.ok ? await resp.json() : false)
    }
    cargar()
  }, [ruta, cambios])

  if (torneo === null) return <p className="p-6 text-tenue">Cargando...</p>
  if (torneo === false) return <p className="p-6 text-tenue">No puedes ver este torneo</p>

  const esEntrenador = rol && rol !== 'alumno'
  const enJuego = torneo.estado === 'publicado' || torneo.estado === 'en_curso'
  const siguiente = SIGUIENTE_PASO[torneo.estado]

  const enviar = async (url, method, cuerpo) => {
    const resp = await acceder(url, { method, body: JSON.stringify(cuerpo) })
    if (!resp.ok) return primerError(await resp.json())
    setCambios((anteriores) => anteriores + 1)
    return null
  }

  const avanzar = async () => {
    if (!window.confirm(`¿${siguiente}?`)) return
    setError(await enviar(`${ruta}avanzar/`, 'POST'))
  }

  const guardar = (inscripcion, datos) =>
    enviar(`${ruta}inscripciones/${inscripcion.id}/`, 'PATCH', datos)

  const apuntar = (combate, ganador, metodo, marcador) =>
    enviar(`${ruta}combates/${combate.id}/`, 'PUT', { ganador, metodo, marcador })

  const programar = (combate, fecha, sala) =>
    enviar(`${ruta}combates/${combate.id}/programar/`, 'PATCH', { fecha, sala: sala || null })

  const borrar = async () => {
    if (!window.confirm(`¿Borrar ${torneo.nombre}?`)) return
    const resp = await acceder(ruta, { method: 'DELETE' })
    if (resp.ok) navigate(`/gimnasios/${gimnasioId}/torneos`)
  }

  const participantes = torneo.inscripciones.filter((i) => i.estado === 'participa')
  const programados = torneo.categorias
    .flatMap((categoria) => categoria.combates.map((c) => ({ ...c, categoria: categoria.nombre })))
    .filter((combate) => combate.fecha)
    .sort((a, b) => new Date(a.fecha) - new Date(b.fecha))

  return (
    <>
      <Link to={`/gimnasios/${gimnasioId}/torneos`} className="text-tenue underline">
        Volver a torneos
      </Link>
      <h1 className="text-2xl font-bold text-tinta">{torneo.nombre}</h1>
      <p className="text-tenue">
        {dia(torneo.fecha)}
        {torneo.lugar && ` - ${torneo.lugar}`} - {ESTADOS_TORNEO[torneo.estado]}
      </p>

      {esEntrenador && siguiente && (
        <button onClick={avanzar} className="rounded bg-primario px-4 py-2 text-white">
          {siguiente}
        </button>
      )}
      {esEntrenador && torneo.estado === 'borrador' && (
        <>
          <p className="max-w-md text-tenue">
            Al abrir la inscripción se apuntará a todos los alumnos de las disciplinas elegidas.
          </p>
          <button onClick={borrar} className="text-tenue underline">
            Borrar torneo
          </button>
        </>
      )}
      {error && <p className="text-primario">{error}</p>}

      {esEntrenador && torneo.inscripciones.length > 0 && (
        <section className="flex w-full max-w-md flex-col gap-2">
          <h2 className="text-xl font-bold text-tinta">
            Inscritos ({participantes.length} de {torneo.inscripciones.length})
          </h2>
          <ul className="flex flex-col gap-2">
            {torneo.inscripciones.map((inscripcion) => (
              <Inscrito
                key={inscripcion.id}
                inscripcion={inscripcion}
                estadoTorneo={torneo.estado}
                categorias={torneo.categorias}
                guardar={guardar}
              />
            ))}
          </ul>
        </section>
      )}

      {rol === 'alumno' &&
        torneo.inscripciones.map((inscripcion) => (
          <p key={inscripcion.id} className="text-tinta">
            Compites con {inscripcion.peso} kg y {inscripcion.edad} años. Si no es correcto, avisa a
            tu entrenador.
          </p>
        ))}

      {programados.length > 0 && (
        <section className="flex w-full max-w-md flex-col gap-2">
          <h2 className="text-xl font-bold text-tinta">Horario de combates</h2>
          <ul className="flex flex-col gap-1">
            {programados.map((combate) => (
              <li key={combate.id} className="rounded border border-borde bg-superficie p-2">
                <p className="text-tinta">
                  {cuando(combate.fecha)}
                  {combate.sala_nombre && ` - ${combate.sala_nombre}`}
                </p>
                <p className="text-tenue">
                  {combate.rojo_nombre || 'Por decidir'} contra {combate.azul_nombre || 'Por decidir'}
                  {' - '}
                  {combate.categoria}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {torneo.categorias.length > 0 && (
        <h2 className="text-xl font-bold text-tinta">Categorías ({torneo.categorias.length})</h2>
      )}
      {torneo.categorias.map((categoria) => (
        <Cuadro
          key={categoria.id}
          categoria={categoria}
          editable={esEntrenador && enJuego}
          salas={salas}
          apuntar={apuntar}
          programar={programar}
        />
      ))}
    </>
  )
}

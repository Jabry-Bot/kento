import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { acceder } from '../api/cliente'
import { Invitaciones } from '../components/Invitaciones'
import { Miembros } from '../components/Miembros'
import { Amonestaciones } from '../components/Amonestaciones'
import { EnviarAviso } from '../components/EnviarAviso'
import { Panel } from '../components/Panel'
import { MiProgreso } from '../components/MiProgreso'
export const Gimnasio = () => {
  const { gimnasioId } = useParams()
  const navigate = useNavigate()
  const [gimnasio, setGimnasio] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    const cargarGimnasio = async () => {
      const resp = await acceder(`/api/gimnasios/${gimnasioId}/`)
      setGimnasio(resp.ok ? await resp.json() : false)
    }
    cargarGimnasio()
  }, [gimnasioId])

  if (gimnasio === null) return <p className="p-6 text-tenue">Cargando...</p>
  if (gimnasio === false) return <p className="p-6 text-tenue">No puedes entrar en este gimnasio</p>

  const esEntrenador = gimnasio.rol !== 'alumno'

  const salir = async () => {
    if (!window.confirm(`¿Salir de ${gimnasio.nombre}?`)) return

    const resp = await acceder(`/api/gimnasios/${gimnasioId}/salir/`, { method: 'POST' })

    if (!resp.ok) {
      const datos = await resp.json()
      setError(datos.error)
      return
    }
    navigate('/')
  }

  return (
    <>
      {gimnasio.logo && (
        <img src={gimnasio.logo} alt="" className="h-20 w-20 rounded object-cover" />
      )}
      <h1 className="text-2xl font-bold text-tinta">{gimnasio.nombre}</h1>
      {gimnasio.rol === 'propietario' && (
        <Link to={`/gimnasios/${gimnasioId}/gestion`} className="text-primario underline">
          Gestión del gimnasio
        </Link>
      )}
      <Link to={`/gimnasios/${gimnasioId}/horario`} className="text-primario underline">
        Horario
      </Link>
      <Link to={`/gimnasios/${gimnasioId}/examenes`} className="text-primario underline">
        Exámenes
      </Link>
      <Link to={`/gimnasios/${gimnasioId}/torneos`} className="text-primario underline">
        Torneos
      </Link>
      <MiProgreso gimnasioId={gimnasioId} />
      {esEntrenador && (
        <Link to={`/gimnasios/${gimnasioId}/temario`} className="text-primario underline">
          Temario
        </Link>
      )}

      {esEntrenador && <Panel gimnasioId={gimnasioId} />}
      {esEntrenador && <EnviarAviso gimnasioId={gimnasioId} />}
      {esEntrenador && <Miembros gimnasioId={gimnasioId} />}
      {esEntrenador && <Invitaciones gimnasioId={gimnasioId} roles={['alumno']} />}
      <Amonestaciones gimnasioId={gimnasioId} rol={gimnasio.rol} />

      <button onClick={salir} className="text-primario underline">
        Salir del gimnasio
      </button>
      {error && <p className="text-primario">{error}</p>}
    </>
  )
}

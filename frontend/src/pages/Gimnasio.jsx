import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { acceder } from '../api/cliente'
import { AQuienAtender } from '../components/AQuienAtender'
import { Amonestaciones } from '../components/Amonestaciones'
import { MiProgreso } from '../components/MiProgreso'
import { Panel } from '../components/Panel'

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

  if (gimnasio === null) return <p className="text-tenue">Cargando...</p>
  if (gimnasio === false) return <p className="text-tenue">No puedes entrar en este gimnasio</p>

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
      <h1 className="text-2xl font-bold text-tinta">{gimnasio.nombre}</h1>

      {esEntrenador && <Panel gimnasioId={gimnasioId} />}
      {esEntrenador && <AQuienAtender gimnasioId={gimnasioId} />}
      <MiProgreso gimnasioId={gimnasioId} />
      {!esEntrenador && <Amonestaciones gimnasioId={gimnasioId} rol={gimnasio.rol} />}

      <button onClick={salir} className="text-tenue underline">
        Salir del gimnasio
      </button>
      {error && <p className="text-primario">{error}</p>}
    </>
  )
}

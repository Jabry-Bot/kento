import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { acceder } from '../api/cliente'
import { EditarGimnasio } from '../components/EditarGimnasio'
import { Invitaciones } from '../components/Invitaciones'
import { Miembros } from '../components/Miembros'
import { Salas } from '../components/Salas'

export const Gestion = () => {
  const { gimnasioId } = useParams()
  const [gimnasio, setGimnasio] = useState(null)

  useEffect(() => {
    const cargarGimnasio = async () => {
      const resp = await acceder(`/api/gimnasios/${gimnasioId}/`)
      setGimnasio(resp.ok ? await resp.json() : false)
    }
    cargarGimnasio()
  }, [gimnasioId])

  if (gimnasio === null) return <p className="p-6 text-tenue">Cargando...</p>
  if (gimnasio === false || gimnasio.rol !== 'propietario') {
    return <p className="p-6 text-tenue">Solo el propietario puede entrar aquí</p>
  }

  return (
    <>
      <Link to={`/gimnasios/${gimnasioId}`} className="text-tenue underline">
        Volver al gimnasio
      </Link>
      <h1 className="text-2xl font-bold text-tinta">Gestión de {gimnasio.nombre}</h1>

      <EditarGimnasio gimnasio={gimnasio} alGuardar={setGimnasio} />
      <Salas gimnasioId={gimnasioId} />
      <Miembros gimnasioId={gimnasioId} equipo />
      <Invitaciones gimnasioId={gimnasioId} roles={['entrenador', 'propietario']} />
    </>
  )
}

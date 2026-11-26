import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { acceder, primerError } from '../api/cliente'

export const Fichar = () => {
  const { gimnasioId, claseId, codigo } = useParams()
  const [mensaje, setMensaje] = useState('Fichando...')

  useEffect(() => {
    const fichar = async () => {
      const resp = await acceder(
        `/api/gimnasios/${gimnasioId}/entrenamiento/clases/${claseId}/fichar/`,
        { method: 'POST', body: JSON.stringify({ codigo }) },
      )
      const datos = await resp.json()
      setMensaje(resp.ok ? datos.mensaje : primerError(datos))
    }
    fichar()
  }, [gimnasioId, claseId, codigo])

  return (
    <>
      <h1 className="text-2xl font-bold text-tinta">{mensaje}</h1>
      <Link to={`/gimnasios/${gimnasioId}`} className="text-primario underline">
        Volver al gimnasio
      </Link>
    </>
  )
}

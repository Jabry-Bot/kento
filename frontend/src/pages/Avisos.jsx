import { useOutletContext, useParams } from 'react-router'
import { Amonestaciones } from '../components/Amonestaciones'
import { EnviarAviso } from '../components/EnviarAviso'

export const Avisos = () => {
  const { gimnasioId } = useParams()
  const gimnasio = useOutletContext()

  if (!gimnasio) return <p className="text-tenue">Cargando...</p>

  return (
    <>
      <h1 className="text-2xl font-bold text-tinta">Avisos</h1>
      <EnviarAviso gimnasioId={gimnasioId} />
      <Amonestaciones gimnasioId={gimnasioId} rol={gimnasio.rol} />
    </>
  )
}

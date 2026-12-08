import { useOutletContext, useParams } from 'react-router'
import { Amonestaciones } from '../components/Amonestaciones'
import { EnviarAviso } from '../components/EnviarAviso'

export const Avisos = () => {
  const { gimnasioId } = useParams()
  const gimnasio = useOutletContext()

  if (!gimnasio) return <p className="text-tenue">Cargando...</p>

  return (
    <>
      <h1 className="titulo text-4xl">Avisos</h1>
      <div className="grid w-full items-start gap-4 lg:grid-cols-2">
        <EnviarAviso gimnasioId={gimnasioId} />
        <Amonestaciones gimnasioId={gimnasioId} rol={gimnasio.rol} />
      </div>
    </>
  )
}

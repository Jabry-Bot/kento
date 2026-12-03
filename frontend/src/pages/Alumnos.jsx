import { useParams } from 'react-router'
import { Invitaciones } from '../components/Invitaciones'
import { Miembros } from '../components/Miembros'

export const Alumnos = () => {
  const { gimnasioId } = useParams()

  return (
    <>
      <h1 className="titulo">Alumnos</h1>
      <div className="grid w-full items-start gap-4 lg:grid-cols-3">
        <div className="lg:order-last">
          <Invitaciones gimnasioId={gimnasioId} roles={['alumno']} />
        </div>
        <div className="lg:col-span-2">
          <Miembros gimnasioId={gimnasioId} />
        </div>
      </div>
    </>
  )
}

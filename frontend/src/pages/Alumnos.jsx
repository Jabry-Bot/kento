import { useParams } from 'react-router'
import { Invitaciones } from '../components/Invitaciones'
import { Miembros } from '../components/Miembros'

export const Alumnos = () => {
  const { gimnasioId } = useParams()

  return (
    <>
      <h1 className="text-2xl font-bold text-tinta">Alumnos</h1>
      <Miembros gimnasioId={gimnasioId} />
      <Invitaciones gimnasioId={gimnasioId} roles={['alumno']} />
    </>
  )
}

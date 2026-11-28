import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { acceder } from '../api/cliente'
import { useSesion } from '../stores/useSesion'

export const MiProgreso = ({ gimnasioId }) => {
  const [disciplinas, setDisciplinas] = useState([])
  const usuario = useSesion((sesion) => sesion.usuario)

  useEffect(() => {
    const cargar = async () => {
      const resp = await acceder(`/api/gimnasios/${gimnasioId}/temario/disciplinas/?mias=1`)
      setDisciplinas(await resp.json())
    }
    cargar()
  }, [gimnasioId])

  return disciplinas.map((disciplina) => (
    <Link
      key={disciplina.id}
      to={`/gimnasios/${gimnasioId}/disciplinas/${disciplina.id}/alumnos/${usuario.id}`}
      className="text-primario underline"
    >
      Mi progreso en {disciplina.nombre}
    </Link>
  ))
}

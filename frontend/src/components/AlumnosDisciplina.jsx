import { useEffect, useState } from 'react'
import { Button, Card } from '@heroui/react'
import { acceder, primerError } from '../api/cliente'
import { useForm } from '../hooks/useForm'
import { Link } from 'react-router'

export const AlumnosDisciplina = ({ gimnasioId, ruta, disciplinaId, grados }) => {
  const [apuntados, setApuntados] = useState([])
  const [alumnos, setAlumnos] = useState([])
  const [error, setError] = useState(null)
  const { usuario, grado, formState, onInputChange, onResetForm } = useForm({
    usuario: '',
    grado: '',
  })
  const rutaAlumnos = `${ruta}disciplinas/${disciplinaId}/alumnos/`

  useEffect(() => {
    const cargar = async () => {
      const respApuntados = await acceder(rutaAlumnos)
      setApuntados(await respApuntados.json())
      const respMiembros = await acceder(`/api/gimnasios/${gimnasioId}/miembros/?todos=1`)
      setAlumnos(await respMiembros.json())
    }
    cargar()
  }, [rutaAlumnos, gimnasioId])

  const apuntar = async (e) => {
    e.preventDefault()

    const resp = await acceder(rutaAlumnos, { method: 'POST', body: JSON.stringify(formState) })
    const datos = await resp.json()

    if (!resp.ok) {
      setError(primerError(datos))
      return
    }
    setApuntados([...apuntados, datos])
    setError(null)
    onResetForm()
  }

  const sinApuntar = alumnos.filter((m) => !apuntados.some((a) => a.usuario.id === m.usuario.id))
  const finales = grados.filter((g) => !grados.some((otro) => otro.padre === g.id))

  return (
    <Card>
      <Card.Header>
        <Card.Title className="text-lg">Alumnos ({apuntados.length})</Card.Title>
      </Card.Header>
      <Card.Content className="gap-3">
        <ul className="flex flex-col divide-y divide-borde">
          {apuntados.map((a) => (
            <li key={a.id} className="flex items-center gap-3 py-2.5">
              <span
                className="h-4 w-4 shrink-0 rounded-full ring-1 ring-borde"
                style={{ backgroundColor: a.grado.color || 'transparent' }}
              />
              <Link
                to={`/gimnasios/${gimnasioId}/alumnos/${a.usuario.id}`}
                className="flex-1 font-semibold text-tinta hover:text-primario"
              >
                {a.usuario.first_name} {a.usuario.last_name}
              </Link>
              <span className="text-sm text-tenue">{a.grado.nombre}</span>
            </li>
          ))}
        </ul>

        <form onSubmit={apuntar} className="flex flex-col gap-2 sm:flex-row">
          <select
            name="usuario"
            value={usuario}
            onChange={onInputChange}
            required
            className="campo flex-1"
          >
            <option value="">Alumno</option>
            {sinApuntar.map((m) => (
              <option key={m.id} value={m.usuario.id}>
                {m.usuario.first_name} {m.usuario.last_name}
              </option>
            ))}
          </select>
          <div className="flex gap-2">
            <select
              name="grado"
              value={grado}
              onChange={onInputChange}
              required
              className="campo flex-1"
            >
              <option value="">Grado inicial</option>
              {finales.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.nombre}
                </option>
              ))}
            </select>
            <Button type="submit" variant="secondary">
              Apuntar
            </Button>
          </div>
        </form>
        {error && <p className="text-sm text-primario">{error}</p>}
      </Card.Content>
    </Card>
  )
}

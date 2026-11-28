import { useEffect, useState } from 'react'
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
    <section className="flex flex-col gap-2">
      <h3 className="font-bold text-tinta">Alumnos ({apuntados.length})</h3>
      <ul className="flex flex-col gap-1">
        {apuntados.map((a) => (
          <li
            key={a.id}
            className="flex items-center gap-3 rounded border border-borde bg-superficie px-3 py-2"
          >
            <span
              className="h-4 w-4 rounded-full border border-borde"
              style={{ backgroundColor: a.grado.color || 'transparent' }}
            />
            <Link
              to={`/gimnasios/${gimnasioId}/disciplinas/${disciplinaId}/alumnos/${a.usuario.id}`}
              className="flex-1 text-tinta underline"
            >
              {a.usuario.first_name} {a.usuario.last_name}
            </Link>
            <span className="text-tenue">{a.grado.nombre}</span>
          </li>
        ))}
      </ul>

      <form onSubmit={apuntar} className="flex flex-col gap-2">
        <select
          name="usuario"
          value={usuario}
          onChange={onInputChange}
          required
          className="rounded border border-borde bg-superficie px-3 py-2"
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
            className="flex-1 rounded border border-borde bg-superficie px-3 py-2"
          >
            <option value="">Grado inicial</option>
            {finales.map((g) => (
              <option key={g.id} value={g.id}>
                {g.nombre}
              </option>
            ))}
          </select>
          <button className="rounded bg-primario px-4 py-2 text-white">Apuntar</button>
        </div>
      </form>
      {error && <p className="text-primario">{error}</p>}
    </section>
  )
}

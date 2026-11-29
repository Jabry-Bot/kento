import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { acceder, primerError } from '../api/cliente'
import { useForm } from '../hooks/useForm'
import { dia } from '../utils/fecha'
import { ESTADOS_TORNEO } from '../utils/torneo'

export const Torneos = () => {
  const { gimnasioId } = useParams()
  const ruta = `/api/gimnasios/${gimnasioId}/`
  const [rol, setRol] = useState(null)
  const [torneos, setTorneos] = useState([])
  const [artes, setArtes] = useState([])
  const [disciplinas, setDisciplinas] = useState([])
  const [elegidas, setElegidas] = useState([])
  const [error, setError] = useState(null)
  const { nombre, fecha, lugar, arte, formState, onInputChange, onResetForm } = useForm({
    nombre: '',
    fecha: '',
    lugar: '',
    arte: '',
  })

  useEffect(() => {
    const cargar = async () => {
      const respGimnasio = await acceder(ruta)
      const gimnasio = await respGimnasio.json()
      setRol(gimnasio.rol)
      const resp = await acceder(`${ruta}torneos/`)
      setTorneos(await resp.json())
      if (gimnasio.rol === 'alumno') return

      const respArtes = await acceder(`${ruta}temario/artes/`)
      setArtes(await respArtes.json())
      const respDisciplinas = await acceder(`${ruta}temario/disciplinas/`)
      setDisciplinas(await respDisciplinas.json())
    }
    cargar()
  }, [ruta])

  const marcar = (id) => {
    setElegidas(elegidas.includes(id) ? elegidas.filter((e) => e !== id) : [...elegidas, id])
  }

  const crear = async (e) => {
    e.preventDefault()
    const resp = await acceder(`${ruta}torneos/`, {
      method: 'POST',
      body: JSON.stringify({ ...formState, disciplinas: elegidas }),
    })
    const datos = await resp.json()

    if (!resp.ok) {
      setError(primerError(datos))
      return
    }
    setTorneos([datos, ...torneos])
    setElegidas([])
    setError(null)
    onResetForm()
  }

  const campo = 'rounded border border-borde bg-superficie px-3 py-2'

  return (
    <>
      <Link to={`/gimnasios/${gimnasioId}`} className="text-tenue underline">
        Volver al gimnasio
      </Link>
      <h1 className="text-2xl font-bold text-tinta">Torneos</h1>

      {rol && torneos.length === 0 && <p className="text-tenue">No hay torneos</p>}
      <ul className="flex w-full max-w-md flex-col gap-2">
        {torneos.map((torneo) => (
          <li key={torneo.id}>
            <Link
              to={`/gimnasios/${gimnasioId}/torneos/${torneo.id}`}
              className="flex flex-col rounded border border-borde bg-superficie p-3"
            >
              <span className="font-bold text-tinta">{torneo.nombre}</span>
              <span className="text-tenue">
                {dia(torneo.fecha)} - {ESTADOS_TORNEO[torneo.estado]}
              </span>
            </Link>
          </li>
        ))}
      </ul>

      {rol && rol !== 'alumno' && (
        <form onSubmit={crear} className="flex w-full max-w-md flex-col gap-2">
          <h2 className="text-xl font-bold text-tinta">Nuevo torneo</h2>
          <input
            name="nombre"
            value={nombre}
            onChange={onInputChange}
            placeholder="Copa de invierno"
            required
            className={campo}
          />
          <input
            type="date"
            name="fecha"
            value={fecha}
            onChange={onInputChange}
            required
            className={campo}
          />
          <input
            name="lugar"
            value={lugar}
            onChange={onInputChange}
            placeholder="Lugar (opcional)"
            className={campo}
          />
          <select name="arte" value={arte} onChange={onInputChange} required className={campo}>
            <option value="">Arte marcial del torneo</option>
            {artes.map((a) => (
              <option key={a.id} value={a.id}>
                {a.nombre}
              </option>
            ))}
          </select>
          <p className="text-tenue">Disciplinas que participan</p>
          {disciplinas.map((d) => (
            <label key={d.id} className="flex items-center gap-2 text-tinta">
              <input
                type="checkbox"
                checked={elegidas.includes(d.id)}
                onChange={() => marcar(d.id)}
              />
              {d.nombre} ({d.arte_nombre})
            </label>
          ))}
          <button className="rounded bg-primario px-4 py-2 text-white">Crear torneo</button>
          {error && <p className="text-primario">{error}</p>}
        </form>
      )}
    </>
  )
}

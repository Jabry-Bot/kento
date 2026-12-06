import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { Button, Chip } from '@heroui/react'
import { acceder, primerError } from '../api/cliente'
import { useForm } from '../hooks/useForm'
import { dia } from '../utils/fecha'
import { COLOR_ESTADO, ESTADOS_TORNEO } from '../utils/torneo'

export const Torneos = () => {
  const { gimnasioId } = useParams()
  const ruta = `/api/gimnasios/${gimnasioId}/`
  const [rol, setRol] = useState(null)
  const [torneos, setTorneos] = useState([])
  const [artes, setArtes] = useState([])
  const [disciplinas, setDisciplinas] = useState([])
  const [elegidas, setElegidas] = useState([])
  const [creando, setCreando] = useState(false)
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
    setCreando(false)
    onResetForm()
  }

  const esEntrenador = rol && rol !== 'alumno'

  return (
    <>
      <div className="flex w-full flex-wrap items-center justify-between gap-3">
        <h1 className="titulo text-4xl">Torneos</h1>
        {esEntrenador && (
          <Button variant={creando ? 'secondary' : 'primary'} onPress={() => setCreando(!creando)}>
            {creando ? 'Cancelar' : 'Nuevo torneo'}
          </Button>
        )}
      </div>

      {creando && (
        <form onSubmit={crear} className="tarjeta grid w-full gap-4 sm:grid-cols-2">
          <label className="etiqueta">
            Nombre
            <input
              name="nombre"
              value={nombre}
              onChange={onInputChange}
              placeholder="Copa de invierno"
              required
              className="campo"
            />
          </label>
          <label className="etiqueta">
            Fecha
            <input
              type="date"
              name="fecha"
              value={fecha}
              onChange={onInputChange}
              required
              className="campo"
            />
          </label>
          <label className="etiqueta">
            Lugar
            <input
              name="lugar"
              value={lugar}
              onChange={onInputChange}
              placeholder="Opcional"
              className="campo"
            />
          </label>
          <label className="etiqueta">
            Arte marcial
            <select name="arte" value={arte} onChange={onInputChange} required className="campo">
              <option value="">Elige uno</option>
              {artes.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.nombre}
                </option>
              ))}
            </select>
          </label>
          <fieldset className="flex flex-col gap-2 sm:col-span-2">
            <legend className="mb-1 text-sm font-medium text-tenue">
              Disciplinas que participan
            </legend>
            <div className="flex flex-wrap gap-2">
              {disciplinas.map((d) => (
                <label
                  key={d.id}
                  className={`cursor-pointer rounded-full px-3 py-1.5 text-sm font-medium ${
                    elegidas.includes(d.id) ? 'bg-primario text-white' : 'bg-elevada text-tinta'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={elegidas.includes(d.id)}
                    onChange={() => marcar(d.id)}
                    className="sr-only"
                  />
                  {d.nombre}
                </label>
              ))}
            </div>
          </fieldset>
          {error && <p className="text-sm text-primario sm:col-span-2">{error}</p>}
          <Button type="submit" className="sm:col-span-2 sm:justify-self-start">
            Crear torneo
          </Button>
        </form>
      )}

      {rol && torneos.length === 0 && (
        <p className="tarjeta w-full text-tenue">Todavía no hay torneos.</p>
      )}
      <ul className="grid w-full gap-4 sm:grid-cols-2">
        {torneos.map((torneo) => (
          <li key={torneo.id}>
            <Link
              to={`/gimnasios/${gimnasioId}/torneos/${torneo.id}`}
              className="tarjeta flex h-full flex-col gap-2 hover:bg-elevada"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-lg font-bold text-tinta">{torneo.nombre}</span>
                <Chip size="sm" variant="soft" color={COLOR_ESTADO[torneo.estado]}>
                  {ESTADOS_TORNEO[torneo.estado]}
                </Chip>
              </div>
              <span className="text-sm text-tenue">
                {dia(torneo.fecha)}
                {torneo.lugar && ` · ${torneo.lugar}`}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  )
}

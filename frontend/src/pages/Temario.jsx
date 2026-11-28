import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { acceder, primerError } from '../api/cliente'
import { useForm } from '../hooks/useForm'
import { Disciplina } from '../components/Disciplina'

export const Temario = () => {
  const { gimnasioId } = useParams()
  const ruta = `/api/gimnasios/${gimnasioId}/temario/`
  const [disciplinas, setDisciplinas] = useState([])
  const [artes, setArtes] = useState([])
  const [elegida, setElegida] = useState(null)
  const [error, setError] = useState(null)
  const [esPropietario, setEsPropietario] = useState(false)
  const { nombre, arte, formState, onInputChange, onResetForm } = useForm({
    nombre: '',
    arte: '',
  })

  useEffect(() => {
    const cargar = async () => {
      const respDisciplinas = await acceder(`${ruta}disciplinas/`)
      setDisciplinas(await respDisciplinas.json())
      const respArtes = await acceder(`${ruta}artes/`)
      setArtes(await respArtes.json())

      const respGimnasio = await acceder(`/api/gimnasios/${gimnasioId}/`)
      const gimnasio = await respGimnasio.json()
      setEsPropietario(gimnasio.rol === 'propietario')
    }
    cargar()
  }, [ruta, gimnasioId])

  const crear = async (e) => {
    e.preventDefault()

    const resp = await acceder(`${ruta}disciplinas/`, {
      method: 'POST',
      body: JSON.stringify(formState),
    })
    const datos = await resp.json()

    if (!resp.ok) {
      setError(primerError(datos))
      return
    }
    setDisciplinas([...disciplinas, datos])
    setElegida(datos.id)
    setError(null)
    onResetForm()
  }

  const alBorrar = () => {
    setDisciplinas(disciplinas.filter((d) => d.id !== elegida))
    setElegida(null)
  }

  return (
    <>
      <Link to={`/gimnasios/${gimnasioId}`} className="text-tenue underline">
        Volver al gimnasio
      </Link>
      <h1 className="text-2xl font-bold text-tinta">Temario</h1>

      <div className="flex w-full max-w-sm flex-wrap gap-2">
        {disciplinas.map((d) => (
          <button
            key={d.id}
            onClick={() => setElegida(d.id)}
            className={`rounded border px-3 py-1 ${
              d.id === elegida ? 'border-primario text-primario' : 'border-borde text-tinta'
            }`}
          >
            {d.nombre}
          </button>
        ))}
      </div>
      {esPropietario && (
        <form onSubmit={crear} className="flex w-full max-w-sm flex-col gap-2">
          <h2 className="text-xl font-bold text-tinta">Nueva disciplina</h2>
          <input
            name="nombre"
            value={nombre}
            onChange={onInputChange}
            placeholder="Judo adultos"
            required
            className="rounded border border-borde bg-superficie px-3 py-2"
          />
          <div className="flex gap-2">
            <select
              name="arte"
              value={arte}
              onChange={onInputChange}
              required
              className="flex-1 rounded border border-borde bg-superficie px-3 py-2"
            >
              <option value="">Arte marcial</option>
              {artes.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.nombre}
                </option>
              ))}
            </select>
            <button className="rounded bg-primario px-4 py-2 text-white">Crear</button>
          </div>
          {error && <p className="text-primario">{error}</p>}
        </form>
      )}

      {elegida && (
        <Disciplina
          key={elegida}
          gimnasioId={gimnasioId}
          ruta={ruta}
          disciplinaId={elegida}
          alBorrar={alBorrar}
          esPropietario={esPropietario}
        />
      )}
    </>
  )
}

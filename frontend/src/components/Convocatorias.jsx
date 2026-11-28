import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { acceder, primerError } from '../api/cliente'
import { useForm } from '../hooks/useForm'
import { cuando } from '../utils/fecha'

export const Convocatorias = ({ gimnasioId }) => {
  const [disciplinas, setDisciplinas] = useState([])
  const [disciplina, setDisciplina] = useState('')
  const [lista, setLista] = useState([])
  const [cambios, setCambios] = useState(0)
  const [error, setError] = useState(null)
  const { formState, onInputChange, onResetForm } = useForm({ fecha: '', lugar: '' })
  const temario = `/api/gimnasios/${gimnasioId}/temario/`
  const ruta = `${temario}disciplinas/${disciplina}/convocatorias/`

  useEffect(() => {
    const cargar = async () => {
      const resp = await acceder(`${temario}disciplinas/`)
      setDisciplinas(await resp.json())
    }
    cargar()
  }, [temario])

  useEffect(() => {
    if (!disciplina) return
    const cargar = async () => {
      const resp = await acceder(ruta)
      setLista(await resp.json())
    }
    cargar()
  }, [disciplina, ruta, cambios])

  const crear = async (e) => {
    e.preventDefault()
    const resp = await acceder(ruta, { method: 'POST', body: JSON.stringify(formState) })
    if (!resp.ok) {
      setError(primerError(await resp.json()))
      return
    }
    setError(null)
    onResetForm()
    setCambios(cambios + 1)
  }

  const campo = 'rounded border border-borde bg-superficie px-3 py-2'

  return (
    <section className="flex w-full max-w-md flex-col gap-2">
      <h2 className="text-xl font-bold text-tinta">Convocatorias</h2>
      <select value={disciplina} onChange={(e) => setDisciplina(e.target.value)} className={campo}>
        <option value="">Elige disciplina</option>
        {disciplinas.map((d) => (
          <option key={d.id} value={d.id}>
            {d.nombre}
          </option>
        ))}
      </select>

      {disciplina && (
        <>
          <ul className="flex flex-col gap-1">
            {lista.map((convocatoria) => (
              <li key={convocatoria.id}>
                <Link
                  to={`/gimnasios/${gimnasioId}/convocatorias/${convocatoria.id}`}
                  className="text-primario underline"
                >
                  {cuando(convocatoria.fecha)}
                  {convocatoria.lugar && ` - ${convocatoria.lugar}`}
                </Link>
              </li>
            ))}
          </ul>
          <form onSubmit={crear} className="flex flex-col gap-2">
            <input
              type="datetime-local"
              name="fecha"
              value={formState.fecha}
              onChange={onInputChange}
              required
              className={campo}
            />
            <input
              name="lugar"
              value={formState.lugar}
              onChange={onInputChange}
              placeholder="Lugar (opcional)"
              className={campo}
            />
            <button className="rounded bg-primario px-4 py-2 text-white">Crear convocatoria</button>
          </form>
        </>
      )}
      {error && <p className="text-primario">{error}</p>}
    </section>
  )
}

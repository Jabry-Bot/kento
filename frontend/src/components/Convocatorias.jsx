import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { Button, Card } from '@heroui/react'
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
      const datos = await resp.json()
      setDisciplinas(datos)
      if (datos.length > 0) setDisciplina(datos[0].id)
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

  return (
    <Card className="w-full max-w-3xl">
      <Card.Header>
        <Card.Title className="text-lg">Convocatorias</Card.Title>
        <Card.Description>Elige una disciplina para ver y crear sus exámenes.</Card.Description>
      </Card.Header>
      <Card.Content className="gap-4">
        <div className="flex flex-wrap gap-2">
          {disciplinas.map((d) => (
            <button
              key={d.id}
              onClick={() => setDisciplina(d.id)}
              className={`chapa px-4 py-1.5 text-sm ${
                d.id === disciplina
                  ? 'bg-primario text-white'
                  : 'bg-elevada text-tinta hover:bg-borde'
              }`}
            >
              {d.nombre}
            </button>
          ))}
        </div>

        {disciplina && (
          <>
            {lista.length === 0 && <p className="text-tenue">Todavía no hay convocatorias.</p>}
            <ul className="flex flex-col gap-2">
              {lista.map((convocatoria) => (
                <li key={convocatoria.id}>
                  <Link
                    to={`/gimnasios/${gimnasioId}/convocatorias/${convocatoria.id}`}
                    className="flex items-center justify-between gap-3 rounded-2xl bg-elevada px-4 py-3 hover:bg-borde"
                  >
                    <span>
                      <span className="block font-semibold text-tinta">
                        {cuando(convocatoria.fecha)}
                      </span>
                      {convocatoria.lugar && (
                        <span className="text-sm text-tenue">{convocatoria.lugar}</span>
                      )}
                    </span>
                    <span className="text-tenue">›</span>
                  </Link>
                </li>
              ))}
            </ul>

            <form onSubmit={crear} className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <label className="etiqueta flex-1">
                Fecha y hora
                <input
                  type="datetime-local"
                  name="fecha"
                  value={formState.fecha}
                  onChange={onInputChange}
                  required
                  className="campo"
                />
              </label>
              <label className="etiqueta flex-1">
                Lugar
                <input
                  name="lugar"
                  value={formState.lugar}
                  onChange={onInputChange}
                  placeholder="Opcional"
                  className="campo"
                />
              </label>
              <Button type="submit" variant="secondary">
                Crear convocatoria
              </Button>
            </form>
          </>
        )}
        {error && <p className="text-sm text-primario">{error}</p>}
      </Card.Content>
    </Card>
  )
}

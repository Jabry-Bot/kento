import { useEffect, useState } from 'react'
import { useParams } from 'react-router'
import { Button, Card } from '@heroui/react'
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
  const [creando, setCreando] = useState(false)
  const { nombre, arte, formState, onInputChange, onResetForm } = useForm({
    nombre: '',
    arte: '',
  })

  useEffect(() => {
    const cargar = async () => {
      const respDisciplinas = await acceder(`${ruta}disciplinas/`)
      const lista = await respDisciplinas.json()
      setDisciplinas(lista)
      if (lista.length > 0) setElegida(lista[0].id)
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
    setCreando(false)
    onResetForm()
  }

  const alBorrar = () => {
    setDisciplinas(disciplinas.filter((d) => d.id !== elegida))
    setElegida(null)
  }

  return (
    <>
      <h1 className="titulo text-4xl">Temario</h1>

      <div className="flex w-full flex-wrap gap-2">
        {disciplinas.map((d) => (
          <button
            key={d.id}
            onClick={() => setElegida(d.id)}
            className={`chapa px-4 py-1.5 text-sm ${
              d.id === elegida ? 'bg-primario text-white' : 'bg-elevada text-tinta hover:bg-borde'
            }`}
          >
            {d.nombre}
          </button>
        ))}
        {esPropietario && !creando && (
          <Button size="sm" variant="ghost" onPress={() => setCreando(true)}>
            + Nueva disciplina
          </Button>
        )}
      </div>

      {creando && (
        <Card className="w-full max-w-md">
          <Card.Header>
            <Card.Title className="text-lg">Nueva disciplina</Card.Title>
          </Card.Header>
          <Card.Content>
            <form onSubmit={crear} className="flex flex-col gap-3">
              <label className="etiqueta">
                Nombre
                <input
                  name="nombre"
                  value={nombre}
                  onChange={onInputChange}
                  placeholder="Judo adultos"
                  required
                  className="campo"
                />
              </label>
              <label className="etiqueta">
                Arte marcial
                <select
                  name="arte"
                  value={arte}
                  onChange={onInputChange}
                  required
                  className="campo"
                >
                  <option value="">Elige uno</option>
                  {artes.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.nombre}
                    </option>
                  ))}
                </select>
              </label>
              <div className="flex gap-2">
                <Button type="submit">Crear</Button>
                <Button variant="ghost" onPress={() => setCreando(false)}>
                  Cancelar
                </Button>
              </div>
              {error && <p className="text-sm text-primario">{error}</p>}
            </form>
          </Card.Content>
        </Card>
      )}

      {disciplinas.length === 0 && !creando && (
        <p className="text-tenue">Todavía no hay disciplinas.</p>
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

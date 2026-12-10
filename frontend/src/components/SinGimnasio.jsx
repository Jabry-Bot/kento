import { useState } from 'react'
import { Button, Card } from '@heroui/react'
import { acceder, primerError } from '../api/cliente'
import { useForm } from '../hooks/useForm'

export const SinGimnasio = ({ alCrear }) => {
  const { nombre, ciudad, formState, onInputChange } = useForm({ nombre: '', ciudad: '' })
  const [error, setError] = useState(null)

  const crearGimnasio = async (e) => {
    e.preventDefault()

    const resp = await acceder('/api/gimnasios/', {
      method: 'POST',
      body: JSON.stringify(formState),
    })
    const datos = await resp.json()

    if (!resp.ok) {
      setError(primerError(datos))
      return
    }
    alCrear(datos)
  }

  return (
    <Card className="w-full max-w-md">
      <Card.Header>
        <Card.Title className="text-lg">Crea tu gimnasio</Card.Title>
        <Card.Description>
          Serás su propietario. Se activa con un pago único y después podrás invitar a entrenadores
          y alumnos.
        </Card.Description>
      </Card.Header>
      <Card.Content>
        <form onSubmit={crearGimnasio} className="flex flex-col gap-3">
          <label className="etiqueta">
            Nombre
            <input
              name="nombre"
              value={nombre}
              onChange={onInputChange}
              placeholder="Dojo Kento"
              required
              className="campo"
            />
          </label>
          <label className="etiqueta">
            Ciudad
            <input
              name="ciudad"
              value={ciudad}
              onChange={onInputChange}
              placeholder="Madrid"
              required
              className="campo"
            />
          </label>
          <Button type="submit">Crear gimnasio</Button>
          {error && <p className="text-sm text-primario">{error}</p>}
        </form>
      </Card.Content>
    </Card>
  )
}

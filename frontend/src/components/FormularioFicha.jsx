import { useState } from 'react'
import { Button, Card } from '@heroui/react'
import { acceder } from '../api/cliente'
import { useForm } from '../hooks/useForm'

export const FormularioFicha = ({ ficha }) => {
  const { fecha_nacimiento, sexo, peso, formState, onInputChange } = useForm({
    fecha_nacimiento: ficha.fecha_nacimiento ?? '',
    sexo: ficha.sexo,
    peso: ficha.peso ?? '',
  })

  const [error, setError] = useState(null)

  const guardarFicha = async (e) => {
    e.preventDefault()

    const resp = await acceder('/api/cuentas/yo/ficha/', {
      method: 'PATCH',
      body: JSON.stringify({
        ...formState,
        fecha_nacimiento: fecha_nacimiento || null,
        peso: peso || null,
      }),
    })

    const datos = await resp.json()

    if (!resp.ok) {
      // DRF devuelve -> {peso: ["Error Peso"],}
      setError(Object.values(datos)[0]?.[0] ?? 'No se ha podido guardar')
      return
    }
    setError('Guardado')
  }
  return (
    <Card className="w-full max-w-md">
      <Card.Header>
        <Card.Title className="text-lg">Mi ficha</Card.Title>
        <Card.Description>La ven los entrenadores de todos tus gimnasios.</Card.Description>
      </Card.Header>
      <Card.Content>
        <form onSubmit={guardarFicha} className="flex flex-col gap-3">
          <label className="etiqueta">
            Fecha de nacimiento
            <input
              type="date"
              name="fecha_nacimiento"
              value={fecha_nacimiento}
              onChange={onInputChange}
              className="campo"
            />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="etiqueta">
              Sexo
              <select name="sexo" value={sexo} onChange={onInputChange} className="campo">
                <option value="">Sin indicar</option>
                <option value="H">Hombre</option>
                <option value="M">Mujer</option>
              </select>
            </label>

            <label className="etiqueta">
              Peso en kg
              <input
                type="number"
                name="peso"
                value={peso}
                onChange={onInputChange}
                step="0.1"
                min="10"
                max="250"
                placeholder="Opcional"
                className="campo"
              />
            </label>
          </div>

          <Button type="submit">Guardar</Button>
          {error && <p className="text-sm text-tenue">{error}</p>}
        </form>
      </Card.Content>
    </Card>
  )
}

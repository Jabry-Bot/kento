import { useState } from 'react'
import { Button } from '@heroui/react'
import { useForm } from '../hooks/useForm'

export const NuevoCombate = ({ alumnos, salas, crear }) => {
  const [error, setError] = useState(null)
  const { rojo, azul, fecha, sala, onInputChange, onResetForm } = useForm({
    rojo: '',
    azul: '',
    fecha: '',
    sala: '',
  })

  const onSubmit = async (e) => {
    e.preventDefault()
    const texto = await crear({ rojo, azul, fecha: fecha || null, sala: sala || null })
    setError(texto)
    if (!texto) onResetForm()
  }

  const opciones = alumnos.map((miembro) => (
    <option key={miembro.id} value={miembro.usuario.id}>
      {miembro.usuario.first_name} {miembro.usuario.last_name}
    </option>
  ))

  return (
    <form onSubmit={onSubmit} className="tarjeta flex w-full flex-col gap-4">
      <h2 className="subtitulo">Nuevo combate</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="etiqueta">
          Esquina roja
          <select name="rojo" value={rojo} onChange={onInputChange} className="campo" required>
            <option value="">Elige un alumno</option>
            {opciones}
          </select>
        </label>
        <label className="etiqueta">
          Esquina azul
          <select name="azul" value={azul} onChange={onInputChange} className="campo" required>
            <option value="">Elige un alumno</option>
            {opciones}
          </select>
        </label>
        <label className="etiqueta">
          Fecha y hora
          <input
            type="datetime-local"
            name="fecha"
            value={fecha}
            onChange={onInputChange}
            className="campo"
          />
        </label>
        <label className="etiqueta">
          Sala
          <select name="sala" value={sala} onChange={onInputChange} className="campo">
            <option value="">Sin sala</option>
            {salas.map((s) => (
              <option key={s.id} value={s.id}>
                {s.nombre}
              </option>
            ))}
          </select>
        </label>
      </div>
      {error && <p className="text-sm text-primario">{error}</p>}
      <Button type="submit" className="self-start">
        Crear combate
      </Button>
    </form>
  )
}

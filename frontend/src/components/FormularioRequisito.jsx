import { useState } from 'react'
import { Button } from '@heroui/react'
import { useForm } from '../hooks/useForm'

export const FormularioRequisito = ({ tipos, alEnviar }) => {
  const [tipo, setTipo] = useState('')
  const { formState: valores, onInputChange, onResetForm } = useForm({})

  const elegido = tipos.find((t) => t.tipo === tipo)

  const cambiarTipo = (e) => {
    setTipo(e.target.value)
    onResetForm()
  }

  const enviar = async (e) => {
    e.preventDefault()

    const parametros = {}
    for (const [clave, valor] of Object.entries(valores)) {
      if (valor !== '') parametros[clave] = Number(valor)
    }

    const ok = await alEnviar({ tipo, parametros })
    if (ok) {
      setTipo('')
      onResetForm()
    }
  }

  return (
    <form onSubmit={enviar} className="flex flex-col gap-2">
      <select value={tipo} onChange={cambiarTipo} required className="campo bg-fondo">
        <option value="">Nuevo requisito</option>
        {tipos.map((t) => (
          <option key={t.tipo} value={t.tipo}>
            {t.texto}
          </option>
        ))}
      </select>

      {elegido && (
        <div className="grid gap-3 sm:grid-cols-2">
          {Object.entries(elegido.parametros).map(([clave, obligatorio]) => (
            <label key={clave} className="etiqueta">
              {elegido.etiquetas[clave]}
              <input
                type="number"
                min="0"
                max={clave === 'porcentaje' ? 100 : undefined}
                name={clave}
                value={valores[clave] ?? ''}
                onChange={onInputChange}
                placeholder={obligatorio ? '' : 'Opcional'}
                required={obligatorio}
                className="campo bg-fondo"
              />
            </label>
          ))}
        </div>
      )}
      {tipo === 'aprobacion' && (
        <p className="text-sm text-tenue">
          El entrenador lo marcará desde la ficha de cada alumno.
        </p>
      )}
      {elegido && (
        <Button type="submit" variant="secondary" className="self-start">
          Añadir requisito
        </Button>
      )}
    </form>
  )
}

import { useState } from 'react'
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
      <select
        value={tipo}
        onChange={cambiarTipo}
        required
        className="rounded border border-borde bg-fondo px-3 py-2"
      >
        <option value="">Nuevo requisito</option>
        {tipos.map((t) => (
          <option key={t.tipo} value={t.tipo}>
            {t.texto}
          </option>
        ))}
      </select>

      {elegido &&
        Object.entries(elegido.parametros).map(([clave, obligatorio]) => (
          <input
            key={clave}
            type="number"
            min="0"
            name={clave}
            value={valores[clave] ?? ''}
            onChange={onInputChange}
            placeholder={obligatorio ? clave : `${clave} (opcional)`}
            required={obligatorio}
            className="rounded border border-borde bg-fondo px-3 py-2"
          />
        ))}
      {elegido && (
        <button className="rounded bg-primario px-4 py-2 text-white">Añadir requisito</button>
      )}
    </form>
  )
}

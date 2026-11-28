import { useState } from 'react'
import { useForm } from '../hooks/useForm'
import { FormularioRequisito } from './FormularioRequisito'

export const Grado = ({ grado, bloques, tipos, ruta, enviar, borrar }) => {
  const [abierto, setAbierto] = useState(false)
  const { titulo, bloque, formState, onInputChange, onResetForm } = useForm({
    titulo: '',
    bloque: '',
  })

  const crearRequisito = (requisito) =>
    enviar(`${ruta}grados/${grado.id}/requisitos/`, {
      method: 'POST',
      body: JSON.stringify(requisito),
    })

  const crearObjetivo = async (e) => {
    e.preventDefault()

    const ok = await enviar(`${ruta}grados/${grado.id}/objetivos/`, {
      method: 'POST',
      body: JSON.stringify({ ...formState, orden: grado.objetivos.length + 1 }),
    })
    if (ok) onResetForm()
  }

  const textoRequisito = (requisito) => {
    const tipo = tipos.find((t) => t.tipo === requisito.tipo)
    const valores = Object.entries(requisito.parametros).map(
      ([clave, valor]) => `${clave}: ${valor}`,
    )
    return `${tipo ? tipo.texto : requisito.tipo} (${valores.join(', ')})`
  }

  const nombreBloque = (id) => bloques.find((b) => b.id === id)?.nombre

  return (
    <div className="rounded border border-borde bg-superficie p-3">
      <div className="flex items-center gap-3">
        <span
          className="h-6 w-6 rounded-full border border-borde"
          style={{ backgroundColor: grado.color || 'transparent' }}
        />
        <button
          onClick={() => setAbierto(!abierto)}
          className="flex-1 text-left font-bold text-tinta"
        >
          {grado.nombre}
        </button>
        <button
          onClick={() => borrar(`${ruta}grados/${grado.id}/`, grado.nombre)}
          className="text-tenue underline"
        >
          Borrar
        </button>
      </div>

      {abierto && (
        <div className="mt-3 flex flex-col gap-3">
          <label className="flex items-center gap-2 text-tenue">
            Se consigue con
            <select
              value={grado.tipo_ascenso}
              onChange={(e) =>
                enviar(`${ruta}grados/${grado.id}/`, {
                  method: 'PATCH',
                  body: JSON.stringify({ tipo_ascenso: e.target.value }),
                })
              }
              className="rounded border border-borde bg-fondo px-3 py-2"
            >
              <option value="examen_club">Examen del club</option>
              <option value="examen_federacion">Examen de federacion</option>
              <option value="entrenador">Decision del entrenador</option>
            </select>
          </label>
          <h4 className="font-bold text-tinta">Requisitos</h4>
          <ul className="flex flex-col gap-1">
            {grado.requisitos.map((requisito) => (
              <li key={requisito.id} className="flex justify-between gap-2 text-tenue">
                <span>{textoRequisito(requisito)}</span>
                <button
                  onClick={() => borrar(`${ruta}requisitos/${requisito.id}/`, 'el requisito')}
                  className="underline"
                >
                  Borrar
                </button>
              </li>
            ))}
          </ul>
          <FormularioRequisito tipos={tipos} alEnviar={crearRequisito} />

          <h4 className="font-bold text-tinta">Objetivos</h4>
          <ul className="flex flex-col gap-1">
            {grado.objetivos.map((objetivo) => (
              <li key={objetivo.id} className="flex justify-between gap-2 text-tenue">
                <span>
                  {objetivo.titulo} - {nombreBloque(objetivo.bloque)}
                </span>
                <button
                  onClick={() => borrar(`${ruta}objetivos/${objetivo.id}/`, objetivo.titulo)}
                  className="underline"
                >
                  Borrar
                </button>
              </li>
            ))}
          </ul>
          <form onSubmit={crearObjetivo} className="flex flex-col gap-2">
            <input
              name="titulo"
              value={titulo}
              onChange={onInputChange}
              placeholder="Low Kick"
              required
              className="rounded border border-borde bg-fondo px-3 py-2"
            />
            <div className="flex gap-2">
              <select
                name="bloque"
                value={bloque}
                onChange={onInputChange}
                required
                className="flex-1 rounded border border-borde bg-fondo px-3 py-2"
              >
                <option className="text-gray-600" value="">
                  Bloque
                </option>
                {bloques.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.nombre}
                  </option>
                ))}
              </select>
              <button className="rounded bg-primario px-4 py-2 text-white">Añadir</button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}

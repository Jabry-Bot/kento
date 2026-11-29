import { useState } from 'react'
import { useForm } from '../hooks/useForm'

const SEXOS = { H: 'Hombre', M: 'Mujer' }

export const Inscrito = ({ inscripcion, estadoTorneo, categorias, guardar }) => {
  const [error, setError] = useState(null)
  const { peso, edad, sexo, onInputChange } = useForm({
    peso: inscripcion.peso ?? '',
    edad: inscripcion.edad ?? '',
    sexo: inscripcion.sexo,
  })
  const participa = inscripcion.estado === 'participa'
  const puedeDescartar = estadoTorneo === 'inscripcion' || (estadoTorneo === 'revision' && participa)
  const campo = 'rounded border border-borde bg-superficie px-2 py-1'

  const cambiar = async (datos) => {
    setError(await guardar(inscripcion, datos))
  }

  return (
    <li className="flex flex-col gap-2 rounded border border-borde bg-superficie p-3">
      <span className="text-tinta">
        <b>{inscripcion.nombre}</b>
        {inscripcion.grado && ` - ${inscripcion.grado}`}
        {!participa && ' (descartado)'}
      </span>

      {estadoTorneo === 'inscripcion' ? (
        <div className="flex flex-wrap items-end gap-2">
          <label className="flex flex-col text-sm text-tenue">
            Peso (kg)
            <input
              type="number"
              step="0.1"
              name="peso"
              value={peso}
              onChange={onInputChange}
              className={`${campo} w-20 text-base text-tinta`}
            />
          </label>
          <label className="flex flex-col text-sm text-tenue">
            Edad
            <input
              type="number"
              name="edad"
              value={edad}
              onChange={onInputChange}
              className={`${campo} w-20 text-base text-tinta`}
            />
          </label>
          <label className="flex flex-col text-sm text-tenue">
            Sexo
            <select
              name="sexo"
              value={sexo}
              onChange={onInputChange}
              className={`${campo} text-base text-tinta`}
            >
              <option value="">Sin indicar</option>
              <option value="H">Hombre</option>
              <option value="M">Mujer</option>
            </select>
          </label>
          <button
            onClick={() => cambiar({ peso: peso || null, edad: edad || null, sexo })}
            className="py-1 text-primario underline"
          >
            Guardar
          </button>
        </div>
      ) : (
        <span className="text-tenue">
          {inscripcion.peso
            ? `${inscripcion.peso} kg - ${inscripcion.edad} años - ${SEXOS[inscripcion.sexo]}`
            : 'Sin datos'}
        </span>
      )}

      {estadoTorneo === 'revision' && participa && (
        <label className="flex flex-col text-sm text-tenue">
          Categoría
          <select
            value={inscripcion.categoria ?? ''}
            onChange={(e) => cambiar({ categoria: e.target.value })}
            className={`${campo} text-base text-tinta`}
          >
            {categorias.map((categoria) => (
              <option key={categoria.id} value={categoria.id}>
                {categoria.nombre}
              </option>
            ))}
          </select>
        </label>
      )}

      {puedeDescartar && (
        <button
          onClick={() => cambiar({ estado: participa ? 'descartada' : 'participa' })}
          className="self-start text-tenue underline"
        >
          {participa ? 'Descartar' : 'Volver a apuntar'}
        </button>
      )}
      {error && <p className="text-primario">{error}</p>}
    </li>
  )
}

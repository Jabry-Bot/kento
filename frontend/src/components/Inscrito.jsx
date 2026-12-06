import { useState } from 'react'
import { Button, Chip } from '@heroui/react'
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
  const puedeDescartar =
    estadoTorneo === 'inscripcion' || (estadoTorneo === 'revision' && participa)

  const cambiar = async (datos) => {
    setError(await guardar(inscripcion, datos))
  }

  return (
    <li className={`tarjeta flex flex-col gap-3 ${participa ? '' : 'opacity-60'}`}>
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-semibold text-tinta">{inscripcion.nombre}</p>
          <p className="text-sm text-tenue">
            {inscripcion.grado || 'Sin grado'}
            {estadoTorneo !== 'inscripcion' &&
              (inscripcion.peso
                ? ` · ${inscripcion.peso} kg · ${inscripcion.edad} años · ${SEXOS[inscripcion.sexo]}`
                : ' · Sin datos')}
          </p>
        </div>
        {!participa && (
          <Chip size="sm" variant="soft">
            Descartado
          </Chip>
        )}
      </div>

      {estadoTorneo === 'inscripcion' && (
        <div className="grid grid-cols-[1fr_1fr_1.4fr] gap-2">
          <label className="etiqueta">
            Peso (kg)
            <input
              type="number"
              step="0.1"
              name="peso"
              value={peso}
              onChange={onInputChange}
              className="campo"
            />
          </label>
          <label className="etiqueta">
            Edad
            <input
              type="number"
              name="edad"
              value={edad}
              onChange={onInputChange}
              className="campo"
            />
          </label>
          <label className="etiqueta">
            Sexo
            <select name="sexo" value={sexo} onChange={onInputChange} className="campo">
              <option value="">Sin indicar</option>
              <option value="H">Hombre</option>
              <option value="M">Mujer</option>
            </select>
          </label>
        </div>
      )}

      {estadoTorneo === 'revision' && participa && (
        <label className="etiqueta">
          Categoría
          <select
            value={inscripcion.categoria ?? ''}
            onChange={(e) => cambiar({ categoria: e.target.value })}
            className="campo"
          >
            {categorias.map((categoria) => (
              <option key={categoria.id} value={categoria.id}>
                {categoria.nombre}
              </option>
            ))}
          </select>
        </label>
      )}

      <div className="flex flex-wrap items-center gap-3">
        {estadoTorneo === 'inscripcion' && (
          <Button
            size="sm"
            variant="secondary"
            onPress={() => cambiar({ peso: peso || null, edad: edad || null, sexo })}
          >
            Guardar datos
          </Button>
        )}
        {puedeDescartar && (
          <Button
            size="sm"
            variant="ghost"
            className="text-tenue"
            onPress={() => cambiar({ estado: participa ? 'descartada' : 'participa' })}
          >
            {participa ? 'Descartar' : 'Volver a apuntar'}
          </Button>
        )}
      </div>

      {error && <p className="text-sm text-primario">{error}</p>}
    </li>
  )
}

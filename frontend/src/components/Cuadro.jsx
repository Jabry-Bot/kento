import { useState } from 'react'
import { useForm } from '../hooks/useForm'
import { cuando, paraInput } from '../utils/fecha'
import { METODOS, PUESTOS, nombreRonda } from '../utils/torneo'

const Combate = ({ combate, editable, salas, apuntar, programar }) => {
  const [error, setError] = useState(null)
  const { metodo, marcador, fecha, sala, onInputChange } = useForm({
    metodo: combate.metodo || 'puntos',
    marcador: combate.marcador,
    fecha: paraInput(combate.fecha),
    sala: combate.sala ?? '',
  })
  const pase = combate.ganador && !combate.azul
  const jugable = editable && combate.rojo && combate.azul
  const programable = editable && !combate.ganador
  const etiqueta = 'flex flex-col text-sm text-tenue'
  const campo = 'rounded border border-borde px-2 py-1 text-base text-tinta'

  const ganar = async (ganador) => {
    setError(await apuntar(combate, ganador, metodo, marcador))
  }

  const guardarProgramacion = async () => {
    setError(await programar(combate, fecha, sala))
  }

  const esquina = (lado, color) => {
    const nombre = combate[`${lado}_nombre`] || (pase ? 'Pase directo' : 'Por decidir')
    const gana = combate[lado] && combate.ganador === combate[lado]
    return (
      <span className={`border-l-4 pl-2 ${color} ${gana ? 'font-bold text-tinta' : 'text-tenue'}`}>
        {nombre}
      </span>
    )
  }

  return (
    <div className="flex flex-col gap-1 rounded border border-borde bg-superficie p-2">
      {esquina('rojo', 'border-red-600')}
      {esquina('azul', 'border-blue-600')}
      {combate.ganador && !pase && (
        <span className="text-tenue">
          {METODOS[combate.metodo]} {combate.marcador}
        </span>
      )}
      {!pase && (
        <span className="text-tenue">
          {combate.fecha ? cuando(combate.fecha) : 'Sin programar'}
          {combate.sala_nombre && ` - ${combate.sala_nombre}`}
        </span>
      )}

      {programable && (
        <div className="flex flex-wrap items-end gap-2">
          <label className={etiqueta}>
            Fecha y hora
            <input
              type="datetime-local"
              name="fecha"
              value={fecha}
              onChange={onInputChange}
              className={campo}
            />
          </label>
          <label className={etiqueta}>
            Sala
            <select name="sala" value={sala} onChange={onInputChange} className={campo}>
              <option value="">Sin sala</option>
              {salas.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nombre}
                </option>
              ))}
            </select>
          </label>
          <button onClick={guardarProgramacion} className="py-1 text-primario underline">
            Programar
          </button>
        </div>
      )}

      {jugable && (
        <div className="flex flex-wrap items-end gap-2">
          <label className={etiqueta}>
            Método
            <select name="metodo" value={metodo} onChange={onInputChange} className={campo}>
              {Object.entries(METODOS).map(([valor, texto]) => (
                <option key={valor} value={valor}>
                  {texto}
                </option>
              ))}
            </select>
          </label>
          <label className={etiqueta}>
            Marcador
            <input
              name="marcador"
              value={marcador}
              onChange={onInputChange}
              placeholder="3-1"
              className={`${campo} w-16`}
            />
          </label>
          <button onClick={() => ganar(combate.rojo)} className="py-1 text-red-600 underline">
            Gana rojo
          </button>
          <button onClick={() => ganar(combate.azul)} className="py-1 text-blue-600 underline">
            Gana azul
          </button>
        </div>
      )}
      {error && <p className="text-primario">{error}</p>}
    </div>
  )
}

export const Cuadro = ({ categoria, editable, salas, apuntar, programar }) => {
  const rondas = [...new Set(categoria.combates.map((combate) => combate.ronda))]
  const ultima = Math.max(...rondas)

  return (
    <section className="flex w-full max-w-md flex-col gap-2">
      <h3 className="font-bold text-tinta">{categoria.nombre}</h3>

      {categoria.combates.length === 0 && (
        <p className="text-primario">Solo hay un competidor: muévelo o descártalo</p>
      )}

      {categoria.podio.length > 0 && (
        <ul className="flex flex-col">
          {categoria.podio.map((puesto) => (
            <li key={puesto.puesto + puesto.nombre} className="text-tinta">
              {PUESTOS[puesto.puesto]}: {puesto.nombre}
            </li>
          ))}
        </ul>
      )}

      {rondas.map((ronda) => (
        <div key={ronda} className="flex flex-col gap-1">
          <h4 className="text-tenue">{nombreRonda(ronda, ultima)}</h4>
          {categoria.combates
            .filter((combate) => combate.ronda === ronda)
            .map((combate) => (
              <Combate
                key={combate.id}
                combate={combate}
                editable={editable}
                salas={salas}
                apuntar={apuntar}
                programar={programar}
              />
            ))}
        </div>
      ))}
    </section>
  )
}

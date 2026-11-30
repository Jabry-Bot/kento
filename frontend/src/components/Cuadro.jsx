import { useState } from 'react'
import { useForm } from '../hooks/useForm'
import { cuando, paraInput } from '../utils/fecha'
import { COLOR_PUESTO, METODOS, PUESTOS, nombreRonda } from '../utils/torneo'

const Combate = ({ combate, elegido, alElegir }) => {
  const pase = combate.ganador && !combate.azul

  const esquina = (lado, color) => {
    const nombre = combate[`${lado}_nombre`] || (pase ? 'Pase directo' : 'Por decidir')
    const gana = combate[lado] && combate.ganador === combate[lado]
    return (
      <span
        className={`truncate border-l-4 pl-2 ${color} ${gana ? 'font-bold text-tinta' : 'text-tenue'}`}
      >
        {nombre}
      </span>
    )
  }

  let detalle = 'Sin programar'
  if (combate.ganador) detalle = `${METODOS[combate.metodo]} ${combate.marcador}`
  else if (combate.fecha) {
    detalle = `${cuando(combate.fecha)}${combate.sala_nombre ? ` · ${combate.sala_nombre}` : ''}`
  }

  const aspecto = `flex w-full flex-col gap-1 rounded-md border bg-superficie p-2 text-left text-sm ${
    elegido ? 'border-primario ring-2 ring-primario/20' : 'border-borde'
  }`
  const contenido = (
    <>
      {esquina('rojo', 'border-red-600')}
      {esquina('azul', 'border-blue-600')}
      {!pase && <span className="text-xs text-tenue">{detalle}</span>}
    </>
  )

  if (!alElegir) {
    return <div className={aspecto}>{contenido}</div>
  }
  return (
    <button onClick={alElegir} className={`${aspecto} hover:border-primario`}>
      {contenido}
    </button>
  )
}

const EditarCombate = ({ combate, salas, apuntar, programar, alCerrar }) => {
  const [error, setError] = useState(null)
  const { metodo, marcador, fecha, sala, onInputChange } = useForm({
    metodo: combate.metodo || 'puntos',
    marcador: combate.marcador,
    fecha: paraInput(combate.fecha),
    sala: combate.sala ?? '',
  })
  const jugable = combate.rojo && combate.azul

  const enviar = async (peticion) => {
    const texto = await peticion
    setError(texto)
    if (!texto) alCerrar()
  }

  return (
    <div className="flex flex-col gap-4 rounded-md border border-borde bg-fondo p-4">
      <div className="flex items-start justify-between gap-2">
        <p className="font-bold text-tinta">
          <span className="text-red-600">{combate.rojo_nombre || 'Por decidir'}</span> contra{' '}
          <span className="text-blue-600">{combate.azul_nombre || 'Por decidir'}</span>
        </p>
        <button onClick={alCerrar} className="text-sm text-tenue hover:text-tinta">
          Cerrar
        </button>
      </div>

      {!combate.ganador && (
        <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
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
          <button
            onClick={() => enviar(programar(combate, fecha, sala))}
            className="boton-secundario"
          >
            Programar
          </button>
        </div>
      )}

      {jugable && (
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="etiqueta">
            Método
            <select name="metodo" value={metodo} onChange={onInputChange} className="campo">
              {Object.entries(METODOS).map(([valor, texto]) => (
                <option key={valor} value={valor}>
                  {texto}
                </option>
              ))}
            </select>
          </label>
          <label className="etiqueta">
            Marcador
            <input
              name="marcador"
              value={marcador}
              onChange={onInputChange}
              placeholder="3-1"
              className="campo"
            />
          </label>
          <button
            onClick={() => enviar(apuntar(combate, combate.rojo, metodo, marcador))}
            className="boton bg-red-600 hover:bg-red-700"
          >
            Gana {combate.rojo_nombre}
          </button>
          <button
            onClick={() => enviar(apuntar(combate, combate.azul, metodo, marcador))}
            className="boton bg-blue-600 hover:bg-blue-700"
          >
            Gana {combate.azul_nombre}
          </button>
        </div>
      )}
      {error && <p className="text-sm text-primario">{error}</p>}
    </div>
  )
}

export const Cuadro = ({ categoria, editable, salas, apuntar, programar }) => {
  const [elegido, setElegido] = useState(null)
  const rondas = [...new Set(categoria.combates.map((combate) => combate.ronda))]
  const ultima = Math.max(...rondas)
  const competidores = categoria.combates
    .filter((combate) => combate.ronda === 1)
    .reduce((total, combate) => total + (combate.rojo ? 1 : 0) + (combate.azul ? 1 : 0), 0)
  const seleccionado = categoria.combates.find((combate) => combate.id === elegido)

  const elegir = (combate) => {
    if (!editable || (combate.ganador && !combate.azul)) return null
    return () => setElegido(combate.id === elegido ? null : combate.id)
  }

  return (
    <section className="tarjeta flex w-full flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="subtitulo">{categoria.nombre}</h3>
        {competidores > 0 && (
          <span className="text-sm text-tenue">{competidores} competidores</span>
        )}
      </div>

      {categoria.combates.length === 0 && (
        <p className="text-sm text-primario">Solo hay un competidor: muévelo o descártalo</p>
      )}

      {categoria.podio.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {categoria.podio.map((puesto) => (
            <li
              key={puesto.puesto + puesto.nombre}
              className={`chapa ${COLOR_PUESTO[puesto.puesto]}`}
            >
              {PUESTOS[puesto.puesto]} · {puesto.nombre}
            </li>
          ))}
        </ul>
      )}

      {rondas.length > 0 && (
        <div className="flex gap-4 overflow-x-auto pb-2">
          {rondas.map((ronda) => (
            <div key={ronda} className="flex min-w-52 flex-1 flex-col gap-2">
              <h4 className="text-xs font-bold tracking-wide text-tenue uppercase">
                {nombreRonda(ronda, ultima)}
              </h4>
              <div className="flex flex-1 flex-col justify-around gap-3">
                {categoria.combates
                  .filter((combate) => combate.ronda === ronda)
                  .map((combate) => (
                    <Combate
                      key={combate.id}
                      combate={combate}
                      elegido={combate.id === elegido}
                      alElegir={elegir(combate)}
                    />
                  ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {editable && seleccionado && (
        <EditarCombate
          key={seleccionado.id}
          combate={seleccionado}
          salas={salas}
          apuntar={apuntar}
          programar={programar}
          alCerrar={() => setElegido(null)}
        />
      )}
      {editable && !seleccionado && rondas.length > 0 && (
        <p className="text-sm text-tenue">
          Pulsa un combate para programarlo o apuntar el resultado
        </p>
      )}
    </section>
  )
}

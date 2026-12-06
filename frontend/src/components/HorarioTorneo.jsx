import { useState } from 'react'
import { AlertDialog, Button } from '@heroui/react'

const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo']

const minutos = (hora) => {
  const [horas, resto] = hora.split(':').map(Number)
  return horas * 60 + resto
}

const diaLargo = (fecha) =>
  new Date(fecha).toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long' })

const hora = (fecha) =>
  new Date(fecha).toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' })

export const HorarioTorneo = ({
  torneo,
  salas,
  esEntrenador,
  programados,
  guardarHorario,
  programarTodo,
}) => {
  const [duracion, setDuracion] = useState(torneo.duracion_combate)
  const [franjas, setFranjas] = useState(
    torneo.franjas.map((franja) => ({
      dia_semana: franja.dia_semana,
      hora_inicio: franja.hora_inicio.slice(0, 5),
      hora_fin: franja.hora_fin.slice(0, 5),
      salas: franja.salas,
    })),
  )
  const [error, setError] = useState(null)
  const [aviso, setAviso] = useState(null)

  const enJuego = torneo.estado === 'publicado' || torneo.estado === 'en_curso'
  const pendientes = torneo.categorias
    .flatMap((categoria) => categoria.combates)
    .filter((combate) => !combate.ganador).length

  const turnos = (franja) =>
    Math.max(Math.floor((minutos(franja.hora_fin) - minutos(franja.hora_inicio)) / duracion), 0)
  const aLaVez = (franja) => Math.max(franja.salas.length, 1)
  const porSemana = franjas.reduce((total, franja) => total + turnos(franja) * aLaVez(franja), 0)
  const semanas = porSemana > 0 ? Math.ceil(pendientes / porSemana) : 0

  const cambiar = (posicion, cambios) => {
    setFranjas(franjas.map((franja, i) => (i === posicion ? { ...franja, ...cambios } : franja)))
  }

  const marcarSala = (posicion, id) => {
    const elegidas = franjas[posicion].salas
    cambiar(posicion, {
      salas: elegidas.includes(id) ? elegidas.filter((e) => e !== id) : [...elegidas, id],
    })
  }

  const anadir = () => {
    setFranjas([...franjas, { dia_semana: 5, hora_inicio: '10:00', hora_fin: '14:00', salas: [] }])
  }

  const quitar = (posicion) => {
    setFranjas(franjas.filter((_, i) => i !== posicion))
  }

  const dias = []
  for (const combate of programados) {
    const titulo = diaLargo(combate.fecha)
    if (dias.at(-1)?.titulo !== titulo) dias.push({ titulo, combates: [] })
    dias.at(-1).combates.push(combate)
  }

  const guardar = async () => {
    const texto = await guardarHorario({ duracion_combate: duracion, franjas })
    setError(texto)
    setAviso(texto ? null : 'Horario guardado')
  }

  const programar = async () => {
    const texto = await programarTodo()
    setError(texto)
    setAviso(texto ? null : 'Combates programados. Los competidores ya tienen el aviso.')
  }

  return (
    <div className="flex w-full flex-col gap-4">
      {esEntrenador && torneo.estado !== 'finalizado' && (
        <section className="tarjeta flex flex-col gap-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h3 className="subtitulo">Horario del torneo</h3>
            <label className="etiqueta w-40">
              Minutos por combate
              <input
                type="number"
                min="1"
                value={duracion}
                onChange={(e) => setDuracion(Number(e.target.value))}
                className="campo"
              />
            </label>
          </div>

          {franjas.length === 0 && (
            <p className="text-sm text-tenue">
              Añade los días y las horas en los que se pelea, por ejemplo los viernes por la tarde y
              los sábados por la mañana.
            </p>
          )}

          {franjas.map((franja, posicion) => (
            <div key={posicion} className="flex flex-col gap-3 rounded-2xl bg-fondo p-3">
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-[1.3fr_1fr_1fr_auto] sm:items-end">
                <label className="etiqueta col-span-2 sm:col-span-1">
                  Día
                  <select
                    value={franja.dia_semana}
                    onChange={(e) => cambiar(posicion, { dia_semana: Number(e.target.value) })}
                    className="campo"
                  >
                    {DIAS.map((dia, numero) => (
                      <option key={dia} value={numero}>
                        {dia}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="etiqueta">
                  Desde
                  <input
                    type="time"
                    value={franja.hora_inicio}
                    onChange={(e) => cambiar(posicion, { hora_inicio: e.target.value })}
                    className="campo"
                  />
                </label>
                <label className="etiqueta">
                  Hasta
                  <input
                    type="time"
                    value={franja.hora_fin}
                    onChange={(e) => cambiar(posicion, { hora_fin: e.target.value })}
                    className="campo"
                  />
                </label>
                <Button
                  variant="ghost"
                  className="col-span-2 text-tenue sm:col-span-1"
                  onPress={() => quitar(posicion)}
                >
                  Quitar
                </Button>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {salas.map((sala) => (
                  <label
                    key={sala.id}
                    className={`cursor-pointer rounded-full px-3 py-1.5 text-sm font-medium ${
                      franja.salas.includes(sala.id)
                        ? 'bg-primario text-white'
                        : 'bg-elevada text-tinta'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={franja.salas.includes(sala.id)}
                      onChange={() => marcarSala(posicion, sala.id)}
                      className="sr-only"
                    />
                    {sala.nombre}
                  </label>
                ))}
                <span className="text-sm text-tenue">
                  {turnos(franja) * aLaVez(franja)} combates ({turnos(franja)} turnos ×{' '}
                  {aLaVez(franja)} a la vez)
                </span>
              </div>
            </div>
          ))}

          <Button variant="secondary" className="self-start" onPress={anadir}>
            Añadir franja
          </Button>

          {franjas.length > 0 && (
            <p className="rounded-2xl bg-fondo p-3 text-sm text-tinta">
              Caben <b>{porSemana} combates por semana</b>.
              {pendientes > 0 && porSemana > 0 && (
                <>
                  {' '}
                  Quedan {pendientes} combates por disputar:{' '}
                  <b>
                    hacen falta al menos {semanas} {semanas === 1 ? 'semana' : 'semanas'}
                  </b>
                  .
                </>
              )}
            </p>
          )}

          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onPress={guardar}>
              Guardar horario
            </Button>
            {enJuego && pendientes > 0 && (
              <AlertDialog>
                <Button>Programar todos los combates</Button>
                <AlertDialog.Backdrop>
                  <AlertDialog.Container>
                    <AlertDialog.Dialog className="sm:max-w-sm">
                      <AlertDialog.Header>
                        <AlertDialog.Heading>¿Programar {pendientes} combates?</AlertDialog.Heading>
                      </AlertDialog.Header>
                      <AlertDialog.Body>
                        <p>Se cambiará la hora de los que ya la tengan.</p>
                      </AlertDialog.Body>
                      <AlertDialog.Footer>
                        <Button slot="close" variant="tertiary">
                          Cancelar
                        </Button>
                        <Button slot="close" onPress={programar}>
                          Programar
                        </Button>
                      </AlertDialog.Footer>
                    </AlertDialog.Dialog>
                  </AlertDialog.Container>
                </AlertDialog.Backdrop>
              </AlertDialog>
            )}
          </div>
          {!enJuego && (
            <p className="text-sm text-tenue">
              Los combates se podrán programar cuando se publiquen los cuadros.
            </p>
          )}
          {aviso && <p className="text-sm text-green-400">{aviso}</p>}
          {error && <p className="text-sm text-primario">{error}</p>}
        </section>
      )}

      {dias.length === 0 && (
        <p className="tarjeta text-tenue">Todavía no hay combates programados.</p>
      )}
      {dias.map((dia) => (
        <section key={dia.titulo} className="flex flex-col gap-2">
          <h3 className="font-bold text-tinta first-letter:uppercase">{dia.titulo}</h3>
          <ul className="flex flex-col gap-2">
            {dia.combates.map((combate) => (
              <li
                key={combate.id}
                className="tarjeta flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:gap-4"
              >
                <span className="flex items-center gap-2 sm:w-40">
                  <span className="text-lg font-bold text-tinta">{hora(combate.fecha)}</span>
                  {combate.sala_nombre && (
                    <span className="chapa bg-elevada text-tenue">{combate.sala_nombre}</span>
                  )}
                </span>
                <span className="flex-1">
                  <span className="text-red-400">{combate.rojo_nombre || 'Por decidir'}</span>{' '}
                  contra{' '}
                  <span className="text-blue-400">{combate.azul_nombre || 'Por decidir'}</span>
                </span>
                <span className="text-sm text-tenue">{combate.categoria}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}

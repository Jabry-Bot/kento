import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { acceder } from '../api/cliente'
import { FormularioHorario } from '../components/FormularioHorario'

const NOMBRES = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']
const ALTO_HORA = 48

const hoy = () => new Date().toLocaleDateString('sv')

const moverDias = (fecha, dias) => {
  const dia = new Date(fecha)
  dia.setUTCDate(dia.getUTCDate() + dias)
  return dia.toISOString().slice(0, 10)
}

const lunesDe = (fecha) => moverDias(fecha, -((new Date(fecha).getUTCDay() + 6) % 7))

const corto = (fecha) =>
  new Date(fecha).toLocaleDateString('es', { day: 'numeric', month: 'short', timeZone: 'UTC' })

const minutos = (hora) => {
  const [horas, resto] = hora.split(':').map(Number)
  return horas * 60 + resto
}

const repartir = (clases) => {
  const carriles = []
  const posiciones = clases.map((clase) => {
    let carril = carriles.findIndex((fin) => fin <= minutos(clase.hora_inicio))
    if (carril === -1) carril = carriles.length
    carriles[carril] = minutos(clase.hora_fin)
    return { clase, carril }
  })
  return { posiciones, total: Math.max(carriles.length, 1) }
}

export const Horario = () => {
  const { gimnasioId } = useParams()
  const [rol, setRol] = useState(null)
  const [semana, setSemana] = useState(hoy())
  const [clases, setClases] = useState([])
  const [creando, setCreando] = useState(false)
  const [elegido, setElegido] = useState(null)
  const [cambios, setCambios] = useState(0)
  const ruta = `/api/gimnasios/${gimnasioId}/entrenamiento/clases/`

  useEffect(() => {
    const cargarRol = async () => {
      const resp = await acceder(`/api/gimnasios/${gimnasioId}/`)
      const datos = await resp.json()
      setRol(datos.rol)
    }
    cargarRol()
  }, [gimnasioId])

  useEffect(() => {
    const cargarClases = async () => {
      const resp = await acceder(`${ruta}?semana=${semana}`)
      setClases(await resp.json())
    }
    cargarClases()
  }, [ruta, semana, cambios])

  const esEntrenador = rol && rol !== 'alumno'
  const enCurso = rol === 'alumno' && clases.find((clase) => clase.abierta)
  const deHoy = hoy()
  const dias = NOMBRES.map((_, posicion) => moverDias(lunesDe(semana), posicion))
  const diaVisible = elegido ?? Math.max(dias.indexOf(deHoy), 0)

  const primera = Math.min(...clases.map((clase) => Math.floor(minutos(clase.hora_inicio) / 60)), 9)
  const ultima = Math.max(...clases.map((clase) => Math.ceil(minutos(clase.hora_fin) / 60)), 21)
  const horas = Array.from({ length: ultima - primera }, (_, i) => primera + i)
  const alto = horas.length * ALTO_HORA
  const ahora = new Date()
  const lineaAhora = ((ahora.getHours() - primera) * 60 + ahora.getMinutes()) * (ALTO_HORA / 60)

  const cambiarSemana = (dias) => {
    setSemana(dias === 0 ? hoy() : moverDias(semana, dias))
    setElegido(null)
  }

  const bloque = ({ clase, carril }, total) => {
    const inicio = minutos(clase.hora_inicio)
    const estilo = {
      top: (inicio - primera * 60) * (ALTO_HORA / 60),
      height: Math.max((minutos(clase.hora_fin) - inicio) * (ALTO_HORA / 60) - 2, 18),
      left: `calc(${(carril * 100) / total}% + 2px)`,
      width: `calc(${100 / total}% - 4px)`,
    }
    const aspecto = `absolute flex flex-col overflow-hidden rounded-md border border-borde px-1.5 py-1 text-xs leading-tight ${
      clase.cancelada ? 'bg-fondo text-tenue line-through' : 'bg-superficie text-tinta shadow-sm'
    }`
    const resumen = [
      `${clase.hora_inicio.slice(0, 5)}–${clase.hora_fin.slice(0, 5)}`,
      clase.disciplina_nombre,
      clase.grupo,
      clase.sala_nombre,
      clase.cancelada && 'Cancelada',
    ]
      .filter(Boolean)
      .join(' · ')
    const contenido =
      estilo.height < 36 ? (
        <span className="truncate">
          <b>{clase.hora_inicio.slice(0, 5)}</b> {clase.disciplina_nombre}
        </span>
      ) : (
        <>
          <span className="truncate font-bold">
            {clase.hora_inicio.slice(0, 5)}
            {total === 1 && `–${clase.hora_fin.slice(0, 5)}`}
          </span>
          <span className="truncate font-medium">{clase.disciplina_nombre}</span>
          {estilo.height >= 60 && clase.grupo && (
            <span className="truncate text-tenue">{clase.grupo}</span>
          )}
          {estilo.height >= 60 && clase.sala_nombre && (
            <span className="truncate text-tenue">{clase.sala_nombre}</span>
          )}
        </>
      )

    const destino = esEntrenador
      ? `/gimnasios/${gimnasioId}/clases/${clase.id}`
      : `/gimnasios/${gimnasioId}/clases/${clase.id}/escanear`
    if ((esEntrenador || clase.abierta) && !clase.cancelada) {
      return (
        <Link
          key={clase.id}
          to={destino}
          state={{ clase }}
          title={resumen}
          style={estilo}
          className={`${aspecto} hover:border-tinta`}
        >
          {contenido}
        </Link>
      )
    }
    return (
      <div key={clase.id} title={resumen} style={estilo} className={aspecto}>
        {contenido}
      </div>
    )
  }

  return (
    <>
      <div className="flex w-full flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="titulo">Horario</h1>
          <p className="text-tenue">
            {corto(dias[0])} – {corto(dias[6])}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <div className="flex overflow-hidden rounded-md border border-borde bg-superficie">
            <button
              onClick={() => cambiarSemana(-7)}
              aria-label="Semana anterior"
              className="px-3 py-2 text-tinta hover:bg-fondo"
            >
              ‹
            </button>
            <button
              onClick={() => cambiarSemana(0)}
              className="border-x border-borde px-3 py-2 text-sm font-medium text-tinta hover:bg-fondo"
            >
              Esta semana
            </button>
            <button
              onClick={() => cambiarSemana(7)}
              aria-label="Semana siguiente"
              className="px-3 py-2 text-tinta hover:bg-fondo"
            >
              ›
            </button>
          </div>
          {esEntrenador && (
            <button
              onClick={() => setCreando(!creando)}
              className={creando ? 'boton-secundario' : 'boton'}
            >
              {creando ? 'Cancelar' : 'Nuevo horario'}
            </button>
          )}
        </div>
      </div>

      {enCurso && (
        <Link
          to={`/gimnasios/${gimnasioId}/clases/${enCurso.id}/escanear`}
          state={{ clase: enCurso }}
          className="tarjeta flex w-full items-center justify-between gap-3 hover:border-tinta"
        >
          <div>
            <p className="text-sm text-tenue">Clase en curso</p>
            <p className="font-bold text-tinta">
              {enCurso.disciplina_nombre} · {enCurso.hora_inicio.slice(0, 5)}–
              {enCurso.hora_fin.slice(0, 5)}
            </p>
          </div>
          <span className="boton">Fichar</span>
        </Link>
      )}

      {creando && (
        <FormularioHorario
          gimnasioId={gimnasioId}
          alCrear={() => {
            setCambios(cambios + 1)
            setCreando(false)
          }}
        />
      )}

      <div className="grid w-full grid-cols-7 gap-1 md:hidden">
        {dias.map((dia, posicion) => (
          <button
            key={dia}
            onClick={() => setElegido(posicion)}
            className={`flex flex-col items-center rounded-md py-1.5 text-xs font-medium ${
              posicion === diaVisible ? 'bg-primario text-white' : 'bg-superficie text-tinta'
            }`}
          >
            {NOMBRES[posicion]}
            <span
              className={`text-base ${dia === deHoy && posicion !== diaVisible ? 'text-primario' : ''}`}
            >
              {new Date(dia).getUTCDate()}
            </span>
          </button>
        ))}
      </div>

      <div className="w-full overflow-hidden rounded-lg border border-borde bg-superficie">
        <div className="hidden border-b border-borde md:grid md:grid-cols-[3.5rem_repeat(7,minmax(0,1fr))]">
          <span />
          {dias.map((dia, posicion) => (
            <div
              key={dia}
              className={`flex items-center justify-center gap-1.5 border-l border-borde py-2 text-sm font-medium ${
                posicion === diaVisible ? 'flex' : 'hidden md:flex'
              } ${dia === deHoy ? 'text-primario' : 'text-tenue'}`}
            >
              {NOMBRES[posicion]}
              <span
                className={`flex h-7 w-7 items-center justify-center rounded-full ${
                  dia === deHoy ? 'bg-primario text-white' : 'text-tinta'
                }`}
              >
                {new Date(dia).getUTCDate()}
              </span>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-[3rem_1fr] md:grid-cols-[3.5rem_repeat(7,minmax(0,1fr))]">
          <div className="relative" style={{ height: alto }}>
            {horas.map((hora, posicion) => (
              <span
                key={hora}
                className="absolute right-2 -translate-y-1/2 text-xs text-tenue"
                style={{ top: posicion * ALTO_HORA }}
              >
                {posicion > 0 && `${hora}:00`}
              </span>
            ))}
          </div>
          {dias.map((dia, posicion) => {
            const { posiciones, total } = repartir(
              clases
                .filter((clase) => clase.fecha === dia)
                .sort((a, b) => minutos(a.hora_inicio) - minutos(b.hora_inicio)),
            )
            return (
              <div
                key={dia}
                className={`relative border-l border-borde ${posicion === diaVisible ? 'block' : 'hidden md:block'} ${
                  dia === deHoy ? 'bg-primario/5' : ''
                }`}
                style={{ height: alto }}
              >
                {horas.map((hora, fila) => (
                  <div
                    key={hora}
                    className="absolute inset-x-0 border-t border-borde"
                    style={{ top: fila * ALTO_HORA }}
                  />
                ))}
                {dia === deHoy && lineaAhora > 0 && lineaAhora < alto && (
                  <div
                    className="absolute inset-x-0 border-t-2 border-primario"
                    style={{ top: lineaAhora }}
                  />
                )}
                {posiciones.map((posicionada) => bloque(posicionada, total))}
              </div>
            )
          })}
        </div>
      </div>

      {clases.length === 0 && <p className="text-sm text-tenue">No hay clases esta semana.</p>}
    </>
  )
}

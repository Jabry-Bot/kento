import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { Card, Chip, ProgressBar } from '@heroui/react'
import { acceder } from '../api/cliente'
import { useSesion } from '../stores/useSesion'

const fechaDentroDe = (dias) => {
  const dia = new Date()
  dia.setDate(dia.getDate() + dias)
  return dia.toLocaleDateString('sv')
}

const proximaClase = (clases) => {
  const ahora = new Date()
  const futuras = clases.filter(
    (clase) => !clase.cancelada && new Date(`${clase.fecha}T${clase.hora_fin}`) > ahora,
  )
  futuras.sort(
    (a, b) => new Date(`${a.fecha}T${a.hora_inicio}`) - new Date(`${b.fecha}T${b.hora_inicio}`),
  )
  return futuras[0] ?? null
}

const diaDeClase = (clase) => {
  const hora = clase.hora_inicio.slice(0, 5)
  if (clase.fecha === fechaDentroDe(0)) return `Hoy, ${hora}`
  if (clase.fecha === fechaDentroDe(1)) return `Mañana, ${hora}`
  const dia = new Date(`${clase.fecha}T00:00`).toLocaleDateString('es', {
    weekday: 'long',
    day: 'numeric',
  })
  return `${dia}, ${hora}`
}

const diasHasta = (fecha) => {
  const unDia = 24 * 60 * 60 * 1000
  const hoy = new Date(new Date().toDateString())
  const dia = new Date(new Date(fecha).toDateString())
  const dias = Math.round((dia - hoy) / unDia)
  if (dias === 0) return 'Hoy'
  if (dias === 1) return 'Mañana'
  return `En ${dias} días`
}

export const InicioAlumno = ({ gimnasioId }) => {
  const yoId = useSesion((sesion) => sesion.usuario?.id)
  const [ficha, setFicha] = useState(null)
  const [caminos, setCaminos] = useState([])
  const [clase, setClase] = useState(null)
  const [examen, setExamen] = useState(null)

  useEffect(() => {
    if (!yoId) return
    const base = `/api/gimnasios/${gimnasioId}/`

    const cargar = async () => {
      const respFicha = await acceder(`${base}alumnos/${yoId}/`)
      if (!respFicha.ok) return
      const datosFicha = await respFicha.json()
      setFicha(datosFicha)

      const lista = []
      for (const disciplina of datosFicha.disciplinas) {
        const resp = await acceder(`${base}temario/disciplinas/${disciplina.id}/alumnos/${yoId}/`)
        if (resp.ok) lista.push({ disciplina, progreso: await resp.json() })
      }
      setCaminos(lista)

      const respEsta = await acceder(`${base}entrenamiento/clases/`)
      const respSiguiente = await acceder(`${base}entrenamiento/clases/?semana=${fechaDentroDe(7)}`)
      const clases = [...(await respEsta.json()), ...(await respSiguiente.json())]
      setClase(proximaClase(clases))

      const respExamenes = await acceder(`${base}temario/examenes/`)
      const examenes = respExamenes.ok ? await respExamenes.json() : []
      const pendientes = examenes.filter(
        (e) => e.estado === 'pendiente' && new Date(e.fecha) > new Date(),
      )
      pendientes.sort((a, b) => new Date(a.fecha) - new Date(b.fecha))
      setExamen(pendientes[0] ?? null)
    }
    cargar()
  }, [gimnasioId, yoId])

  if (!ficha) return null

  const racha = ficha.asistencia.racha

  const cifras = [
    {
      texto: 'Próxima clase',
      valor: clase ? diaDeClase(clase) : 'Sin clases',
      detalle: clase
        ? [clase.disciplina_nombre, clase.sala_nombre].filter(Boolean).join(' · ')
        : 'No hay clases en los próximos días',
    },
    {
      texto: 'Racha',
      valor: `${racha} ${racha === 1 ? 'semana' : 'semanas'}`,
      detalle:
        racha > 0
          ? `seguidas viniendo a clase · ${ficha.asistencia.ultimo_mes} clases en 30 días`
          : 'Ven esta semana para empezar una',
    },
    {
      texto: 'Próximo examen',
      valor: examen ? diasHasta(examen.fecha) : 'Sin fecha',
      detalle: examen
        ? `${examen.grado} · ${examen.disciplina}${examen.confirmado ? '' : ' · sin confirmar'}`
        : 'No estás inscrito en ningún examen',
    },
  ]

  return (
    <>
      {clase?.abierta && (
        <Link
          to={`/gimnasios/${gimnasioId}/clases/${clase.id}/escanear`}
          state={{ clase }}
          className="tarjeta flex w-full items-center justify-between gap-3 hover:bg-elevada"
        >
          <div>
            <p className="text-sm text-tenue">Tu clase ha empezado</p>
            <p className="font-bold text-tinta">{clase.disciplina_nombre}</p>
          </div>
          <span className="boton">Fichar</span>
        </Link>
      )}

      <section className="grid w-full gap-4 sm:grid-cols-3">
        {cifras.map((cifra) => (
          <Card key={cifra.texto}>
            <Card.Content className="gap-1">
              <p className="text-sm text-tenue">{cifra.texto}</p>
              <p className="text-3xl font-extrabold tracking-tight text-tinta first-letter:uppercase">
                {cifra.valor}
              </p>
              <p className="text-sm text-tenue">{cifra.detalle}</p>
            </Card.Content>
          </Card>
        ))}
      </section>

      {caminos.length > 0 && (
        <section className="flex w-full flex-col gap-3">
          <div className="flex items-baseline justify-between">
            <h2 className="subtitulo">Tu camino</h2>
            <Link
              to={`/gimnasios/${gimnasioId}/progreso`}
              className="text-sm font-semibold text-primario hover:underline"
            >
              Ver detalle
            </Link>
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            {caminos.map(({ disciplina, progreso }) => {
              const superados = progreso.objetivos.filter((o) => o.estado === 'superado').length
              const total = progreso.objetivos.length
              const cumplidos = progreso.requisitos.filter((r) => r.cumple).length
              return (
                <Card key={disciplina.id}>
                  <Card.Header className="flex-row items-center gap-3">
                    <span
                      className="h-8 w-8 shrink-0 rounded-full ring-1 ring-borde"
                      style={{ backgroundColor: disciplina.color || 'transparent' }}
                    />
                    <div className="min-w-0 flex-1">
                      <Card.Title className="text-lg">{disciplina.nombre}</Card.Title>
                      <Card.Description>
                        {progreso.siguiente
                          ? `${progreso.grado} → ${progreso.siguiente}`
                          : `${progreso.grado} · último grado`}
                      </Card.Description>
                    </div>
                    {progreso.listo && (
                      <Chip size="sm" color="success" variant="soft">
                        Listo
                      </Chip>
                    )}
                  </Card.Header>
                  {progreso.siguiente && (
                    <Card.Content className="gap-2">
                      {total > 0 && (
                        <ProgressBar
                          value={superados}
                          maxValue={total}
                          color="success"
                          aria-label="Objetivos superados"
                        >
                          <div className="flex justify-between text-sm">
                            <span className="text-tenue">Objetivos</span>
                            <span className="font-semibold text-tinta">
                              {superados} de {total}
                            </span>
                          </div>
                          <ProgressBar.Track>
                            <ProgressBar.Fill />
                          </ProgressBar.Track>
                        </ProgressBar>
                      )}
                      {progreso.requisitos.length > 0 && (
                        <p className="text-sm text-tenue">
                          {cumplidos} de {progreso.requisitos.length} requisitos cumplidos
                        </p>
                      )}
                    </Card.Content>
                  )}
                </Card>
              )
            })}
          </div>
        </section>
      )}
    </>
  )
}

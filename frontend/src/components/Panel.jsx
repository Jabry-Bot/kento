import { useEffect, useState } from 'react'
import { Card } from '@heroui/react'
import { acceder } from '../api/cliente'
import { diaCorto } from '../utils/fecha'

export const Panel = ({ gimnasioId }) => {
  const [datos, setDatos] = useState(null)

  useEffect(() => {
    const cargar = async () => {
      const resp = await acceder(`/api/gimnasios/${gimnasioId}/datos/`)
      if (resp.ok) setDatos(await resp.json())
    }
    cargar()
  }, [gimnasioId])

  if (!datos) return null

  const anterior = datos.asistencias_semana_anterior
  const cambio = anterior
    ? Math.round(((datos.asistencias_semana - anterior) * 100) / anterior)
    : null
  const examen = datos.proximo_examen

  const cifras = [
    {
      valor: datos.alumnos,
      texto: 'Alumnos activos',
      detalle: `${datos.altas_30_dias} altas en 30 días`,
    },
    {
      valor: datos.asistencias_semana,
      texto: 'Asistencias esta semana',
      detalle:
        cambio === null
          ? 'Sin datos de la semana anterior'
          : `${cambio >= 0 ? '+' : ''}${cambio} % frente a la anterior`,
      color: cambio !== null && cambio < 0 ? 'text-primario' : 'text-green-400',
    },
    {
      valor: examen ? diaCorto(examen.fecha) : 'Sin fecha',
      texto: 'Próximo examen',
      detalle: examen
        ? `${examen.disciplina} · ${examen.inscritos} inscritos`
        : 'No hay convocatorias',
    },
  ]

  return (
    <section className="grid w-full gap-4 sm:grid-cols-3">
      {cifras.map((cifra) => (
        <Card key={cifra.texto}>
          <Card.Content className="gap-1">
            <p className="text-sm text-tenue">{cifra.texto}</p>
            <p className="text-4xl font-extrabold tracking-tight text-tinta">{cifra.valor}</p>
            <p className={`text-sm ${cifra.color ?? 'text-tenue'}`}>{cifra.detalle}</p>
          </Card.Content>
        </Card>
      ))}
    </section>
  )
}

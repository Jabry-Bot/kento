import { useEffect, useState } from 'react'
import { useParams } from 'react-router'
import { Button, Card, Chip } from '@heroui/react'
import { acceder } from '../api/cliente'
import { Convocatorias } from '../components/Convocatorias'
import { cuando } from '../utils/fecha'

const ESTADOS = {
  pendiente: { texto: 'Pendiente', color: 'default' },
  aprobado: { texto: 'Aprobado', color: 'success' },
  suspendido: { texto: 'Suspendido', color: 'danger' },
}

const nota = (aprobado) => {
  if (aprobado === null) return { texto: 'Sin calificar', color: 'text-tenue' }
  if (aprobado) return { texto: 'Apto', color: 'text-green-400' }
  return { texto: 'No apto', color: 'text-primario' }
}

export const Examenes = () => {
  const { gimnasioId } = useParams()
  const [rol, setRol] = useState(null)
  const [examenes, setExamenes] = useState([])
  const ruta = `/api/gimnasios/${gimnasioId}/temario/examenes/`

  useEffect(() => {
    const cargar = async () => {
      const respGimnasio = await acceder(`/api/gimnasios/${gimnasioId}/`)
      setRol((await respGimnasio.json()).rol)
      const resp = await acceder(ruta)
      setExamenes(resp.ok ? await resp.json() : [])
    }
    cargar()
  }, [gimnasioId, ruta])

  const confirmar = async (examen) => {
    const resp = await acceder(`${ruta}${examen.id}/confirmar/`, { method: 'POST' })
    if (!resp.ok) return
    const datos = await resp.json()
    setExamenes(examenes.map((e) => (e.id === datos.id ? datos : e)))
  }

  return (
    <>
      <h1 className="titulo text-4xl">Exámenes</h1>
      {rol && rol !== 'alumno' && <Convocatorias gimnasioId={gimnasioId} />}
      {rol === 'alumno' && examenes.length === 0 && (
        <p className="text-tenue">No tienes exámenes.</p>
      )}

      {examenes.length > 0 && <h2 className="subtitulo">Mis exámenes</h2>}
      <ul className="grid w-full gap-4 lg:grid-cols-2">
        {examenes.map((examen) => (
          <li key={examen.id}>
            <Card className="h-full">
              <Card.Header className="flex-row items-start justify-between gap-3">
                <div>
                  <Card.Title className="text-lg">{examen.grado}</Card.Title>
                  <Card.Description>
                    {examen.disciplina} · {cuando(examen.fecha)}
                    {examen.lugar && ` · ${examen.lugar}`}
                  </Card.Description>
                </div>
                <Chip size="sm" variant="soft" color={ESTADOS[examen.estado].color}>
                  {ESTADOS[examen.estado].texto}
                </Chip>
              </Card.Header>
              <Card.Content className="gap-3">
                <ul className="flex flex-col divide-y divide-borde">
                  {examen.bloques.map((bloque) => (
                    <li key={bloque.id} className="flex justify-between py-2 text-sm">
                      <span className="text-tinta">{bloque.nombre}</span>
                      <span className={`font-semibold ${nota(bloque.aprobado).color}`}>
                        {nota(bloque.aprobado).texto}
                      </span>
                    </li>
                  ))}
                </ul>
                {examen.observacion && (
                  <p className="rounded-2xl bg-elevada px-4 py-3 text-sm text-tenue italic">
                    {examen.observacion}
                  </p>
                )}
              </Card.Content>
              {examen.estado === 'pendiente' && (
                <Card.Footer>
                  {examen.confirmado ? (
                    <span className="text-sm text-green-400">✓ Asistencia confirmada</span>
                  ) : (
                    <Button size="sm" onPress={() => confirmar(examen)}>
                      Confirmar asistencia
                    </Button>
                  )}
                </Card.Footer>
              )}
            </Card>
          </li>
        ))}
      </ul>
    </>
  )
}

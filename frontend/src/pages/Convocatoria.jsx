import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { AlertDialog, Button, Card, Chip } from '@heroui/react'
import { acceder, primerError } from '../api/cliente'
import { cuando } from '../utils/fecha'

const ESTADOS = {
  pendiente: { texto: 'Pendiente', color: 'default' },
  aprobado: { texto: 'Aprobado', color: 'success' },
  suspendido: { texto: 'Suspendido', color: 'danger' },
}

export const Convocatoria = () => {
  const { gimnasioId, convocatoriaId } = useParams()
  const navigate = useNavigate()
  const [datos, setDatos] = useState(null)
  const [error, setError] = useState(null)
  const [cambios, setCambios] = useState(0)
  const [aInscribir, setAInscribir] = useState(null)
  const [suspenso, setSuspenso] = useState(null)
  const [observacion, setObservacion] = useState('')
  const temario = `/api/gimnasios/${gimnasioId}/temario/`
  const ruta = `${temario}convocatorias/${convocatoriaId}/`

  useEffect(() => {
    const cargar = async () => {
      const resp = await acceder(ruta)
      setDatos(resp.ok ? await resp.json() : false)
    }
    cargar()
  }, [ruta, cambios])

  if (datos === null) return <p className="text-tenue">Cargando...</p>
  if (datos === false) return <p className="text-tenue">No se puede ver esta convocatoria</p>

  const enviar = async (url, method, cuerpo) => {
    const resp = await acceder(url, { method, body: JSON.stringify(cuerpo) })
    if (!resp.ok) {
      setError(primerError(await resp.json()))
      return
    }
    setError(null)
    setCambios(cambios + 1)
  }

  const inscribir = (candidato) => {
    enviar(`${ruta}examenes/`, 'POST', { usuario: candidato.usuario })
  }

  const pulsarInscribir = (candidato) => {
    if (candidato.falta.length > 0) {
      setAInscribir(candidato)
      return
    }
    inscribir(candidato)
  }

  const confirmarInscripcion = () => {
    inscribir(aInscribir)
    setAInscribir(null)
  }

  const calificar = (examen, bloque, aprobado, texto) => {
    enviar(`${temario}examenes/${examen.id}/resultados/`, 'PUT', {
      bloque: bloque.id,
      aprobado,
      observacion: texto,
    })
  }

  const pulsarNoApto = (examen, bloque) => {
    setObservacion(examen.observacion)
    setSuspenso({ examen, bloque })
  }

  const confirmarNoApto = () => {
    calificar(suspenso.examen, suspenso.bloque, false, observacion)
    setSuspenso(null)
  }

  const borrar = async () => {
    const resp = await acceder(ruta, { method: 'DELETE' })
    if (resp.ok) navigate(`/gimnasios/${gimnasioId}/examenes`)
  }

  const colorBoton = (activo, color) => (activo ? color : 'bg-elevada text-tenue hover:text-tinta')

  return (
    <>
      <div className="flex w-full max-w-3xl items-start gap-2">
        <Link
          to={`/gimnasios/${gimnasioId}/examenes`}
          aria-label="Volver a exámenes"
          title="Volver a exámenes"
          className="-ml-2 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-tenue hover:bg-superficie hover:text-tinta"
        >
          ←
        </Link>
        <div className="flex-1">
          <h1 className="titulo text-3xl">Examen del {cuando(datos.fecha)}</h1>
          {datos.lugar && <p className="text-tenue">{datos.lugar}</p>}
        </div>
      </div>
      {error && <p className="rounded-2xl bg-primario/10 px-4 py-3 text-primario">{error}</p>}

      <Card className="w-full max-w-3xl">
        <Card.Header>
          <Card.Title className="text-lg">Inscritos ({datos.examenes.length})</Card.Title>
          <Card.Description>Marca cada bloque como apto o no apto.</Card.Description>
        </Card.Header>
        <Card.Content className="gap-3">
          {datos.examenes.length === 0 && <p className="text-tenue">Todavía no hay nadie.</p>}
          {datos.examenes.map((examen) => (
            <div key={examen.id} className="flex flex-col gap-3 rounded-2xl bg-elevada p-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="flex-1 font-semibold text-tinta">
                  {examen.nombre} <span className="font-normal text-tenue">· {examen.grado}</span>
                </span>
                <Chip size="sm" variant="soft">
                  {examen.confirmado ? 'Confirmado' : 'Sin confirmar'}
                </Chip>
                <Chip size="sm" variant="soft" color={ESTADOS[examen.estado].color}>
                  {ESTADOS[examen.estado].texto}
                </Chip>
              </div>
              {examen.bloques.map((bloque) => (
                <div key={bloque.id} className="flex items-center gap-2">
                  <span className="flex-1 text-sm text-tinta">{bloque.nombre}</span>
                  <button
                    onClick={() => calificar(examen, bloque, true, examen.observacion)}
                    disabled={examen.estado === 'aprobado'}
                    className={`chapa px-3 py-1 ${colorBoton(
                      bloque.aprobado === true,
                      'bg-green-500/15 text-green-400',
                    )}`}
                  >
                    Apto
                  </button>
                  <button
                    onClick={() => pulsarNoApto(examen, bloque)}
                    disabled={examen.estado === 'aprobado'}
                    className={`chapa px-3 py-1 ${colorBoton(
                      bloque.aprobado === false,
                      'bg-primario/15 text-primario',
                    )}`}
                  >
                    No apto
                  </button>
                </div>
              ))}
              {examen.observacion && (
                <p className="text-sm text-tenue italic">{examen.observacion}</p>
              )}
            </div>
          ))}
        </Card.Content>
      </Card>

      <Card className="w-full max-w-3xl">
        <Card.Header>
          <Card.Title className="text-lg">Candidatos</Card.Title>
          <Card.Description>Alumnos de la disciplina que aún no están inscritos.</Card.Description>
        </Card.Header>
        <Card.Content>
          {datos.candidatos.length === 0 && (
            <p className="text-tenue">No queda nadie por inscribir.</p>
          )}
          <ul className="flex flex-col divide-y divide-borde">
            {datos.candidatos.map((candidato) => (
              <li key={candidato.usuario} className="flex items-center gap-3 py-3">
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="font-semibold text-tinta">
                    {candidato.nombre}{' '}
                    <span className="font-normal text-tenue">· {candidato.grado}</span>
                  </span>
                  {candidato.falta.length === 0 ? (
                    <span className="text-sm text-green-400">Listo</span>
                  ) : (
                    <span className="text-sm text-tenue">
                      Le falta: {candidato.falta.join(', ')}
                    </span>
                  )}
                </div>
                <Button size="sm" variant="secondary" onPress={() => pulsarInscribir(candidato)}>
                  Inscribir
                </Button>
              </li>
            ))}
          </ul>
        </Card.Content>
      </Card>

      <AlertDialog>
        <Button size="sm" variant="danger-soft">
          Borrar convocatoria
        </Button>
        <AlertDialog.Backdrop>
          <AlertDialog.Container>
            <AlertDialog.Dialog className="sm:max-w-sm">
              <AlertDialog.Header>
                <AlertDialog.Heading>¿Borrar la convocatoria?</AlertDialog.Heading>
              </AlertDialog.Header>
              <AlertDialog.Body>
                <p className="text-tenue">Se borrarán también sus inscritos y notas.</p>
              </AlertDialog.Body>
              <AlertDialog.Footer>
                <Button slot="close" variant="tertiary">
                  Cancelar
                </Button>
                <Button slot="close" variant="danger" onPress={borrar}>
                  Borrar
                </Button>
              </AlertDialog.Footer>
            </AlertDialog.Dialog>
          </AlertDialog.Container>
        </AlertDialog.Backdrop>
      </AlertDialog>

      <AlertDialog.Backdrop isOpen={aInscribir !== null} onOpenChange={() => setAInscribir(null)}>
        <AlertDialog.Container>
          <AlertDialog.Dialog className="sm:max-w-sm">
            <AlertDialog.Header>
              <AlertDialog.Heading>¿Inscribir a {aInscribir?.nombre}?</AlertDialog.Heading>
            </AlertDialog.Header>
            <AlertDialog.Body>
              <p className="text-tenue">
                Le falta: {aInscribir?.falta.join(', ')}. Puedes inscribirlo de todas formas.
              </p>
            </AlertDialog.Body>
            <AlertDialog.Footer>
              <Button slot="close" variant="tertiary">
                Cancelar
              </Button>
              <Button onPress={confirmarInscripcion}>Inscribir</Button>
            </AlertDialog.Footer>
          </AlertDialog.Dialog>
        </AlertDialog.Container>
      </AlertDialog.Backdrop>

      <AlertDialog.Backdrop isOpen={suspenso !== null} onOpenChange={() => setSuspenso(null)}>
        <AlertDialog.Container>
          <AlertDialog.Dialog className="sm:max-w-md">
            <AlertDialog.Header>
              <AlertDialog.Heading>No apto en {suspenso?.bloque.nombre}</AlertDialog.Heading>
            </AlertDialog.Header>
            <AlertDialog.Body>
              <label className="etiqueta">
                Observación para el alumno
                <textarea
                  value={observacion}
                  onChange={(e) => setObservacion(e.target.value)}
                  maxLength={200}
                  rows={3}
                  placeholder="Qué tiene que mejorar"
                  className="campo resize-none"
                />
              </label>
            </AlertDialog.Body>
            <AlertDialog.Footer>
              <Button slot="close" variant="tertiary">
                Cancelar
              </Button>
              <Button variant="danger" onPress={confirmarNoApto}>
                Guardar no apto
              </Button>
            </AlertDialog.Footer>
          </AlertDialog.Dialog>
        </AlertDialog.Container>
      </AlertDialog.Backdrop>
    </>
  )
}

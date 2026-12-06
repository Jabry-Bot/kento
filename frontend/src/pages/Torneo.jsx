import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { AlertDialog, Button, Tabs } from '@heroui/react'
import { acceder, primerError } from '../api/cliente'
import { Cuadro } from '../components/Cuadro'
import { HorarioTorneo } from '../components/HorarioTorneo'
import { Inscrito } from '../components/Inscrito'
import { dia } from '../utils/fecha'
import { ETAPAS, SIGUIENTE_PASO } from '../utils/torneo'

export const Torneo = () => {
  const { gimnasioId, torneoId } = useParams()
  const navigate = useNavigate()
  const ruta = `/api/gimnasios/${gimnasioId}/torneos/${torneoId}/`
  const [rol, setRol] = useState(null)
  const [salas, setSalas] = useState([])
  const [torneo, setTorneo] = useState(null)
  const [pestana, setPestana] = useState(null)
  const [cambios, setCambios] = useState(0)
  const [error, setError] = useState(null)

  useEffect(() => {
    const cargarGimnasio = async () => {
      const resp = await acceder(`/api/gimnasios/${gimnasioId}/`)
      const gimnasio = await resp.json()
      setRol(gimnasio.rol)
      if (gimnasio.rol === 'alumno') return
      const respSalas = await acceder(`/api/gimnasios/${gimnasioId}/salas/`)
      setSalas(await respSalas.json())
    }
    cargarGimnasio()
  }, [gimnasioId])

  useEffect(() => {
    const cargar = async () => {
      const resp = await acceder(ruta)
      setTorneo(resp.ok ? await resp.json() : false)
    }
    cargar()
  }, [ruta, cambios])

  if (torneo === null) return <p className="text-tenue">Cargando...</p>
  if (torneo === false) return <p className="text-tenue">No puedes ver este torneo</p>

  const esEntrenador = rol && rol !== 'alumno'
  const enJuego = torneo.estado === 'publicado' || torneo.estado === 'en_curso'
  const siguiente = SIGUIENTE_PASO[torneo.estado]
  const etapa = ETAPAS.findIndex(([clave]) => clave === torneo.estado)

  const enviar = async (url, method, cuerpo) => {
    const resp = await acceder(url, { method, body: JSON.stringify(cuerpo) })
    if (!resp.ok) return primerError(await resp.json())
    setCambios((anteriores) => anteriores + 1)
    return null
  }

  const avanzar = async () => {
    const texto = await enviar(`${ruta}avanzar/`, 'POST')
    setError(texto)
    if (!texto) setPestana(null)
  }

  const guardar = (inscripcion, datos) =>
    enviar(`${ruta}inscripciones/${inscripcion.id}/`, 'PATCH', datos)

  const apuntar = (combate, ganador, metodo, marcador) =>
    enviar(`${ruta}combates/${combate.id}/`, 'PUT', { ganador, metodo, marcador })

  const programar = (combate, fecha, sala) =>
    enviar(`${ruta}combates/${combate.id}/programar/`, 'PATCH', { fecha, sala: sala || null })

  const borrar = async () => {
    const resp = await acceder(ruta, { method: 'DELETE' })
    if (resp.ok) navigate(`/gimnasios/${gimnasioId}/torneos`)
  }

  const participantes = torneo.inscripciones.filter((i) => i.estado === 'participa')
  const programados = torneo.categorias
    .flatMap((categoria) => categoria.combates.map((c) => ({ ...c, categoria: categoria.nombre })))
    .filter((combate) => combate.fecha)
    .sort((a, b) => new Date(a.fecha) - new Date(b.fecha))

  const pestanas = [
    esEntrenador && {
      clave: 'inscritos',
      texto: `Inscritos (${participantes.length} de ${torneo.inscripciones.length})`,
    },
    { clave: 'cuadros', texto: `Cuadros (${torneo.categorias.length})` },
    { clave: 'horario', texto: `Horario (${programados.length})` },
  ].filter(Boolean)
  const porDefecto = esEntrenador && etapa < 3 ? 'inscritos' : 'cuadros'
  const actual = pestana ?? porDefecto

  return (
    <>
      <Link
        to={`/gimnasios/${gimnasioId}/torneos`}
        aria-label="Volver a torneos"
        title="Volver a torneos"
        className="-ml-2 flex h-9 w-9 items-center justify-center rounded-full text-tenue hover:bg-superficie hover:text-tinta"
      >
        <svg
          viewBox="0 0 24 24"
          className="h-5 w-5"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M19 12H5M12 19l-7-7 7-7" />
        </svg>
      </Link>

      <div className="flex w-full flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="titulo text-4xl">{torneo.nombre}</h1>
          <p className="text-tenue">
            {dia(torneo.fecha)}
            {torneo.lugar && ` · ${torneo.lugar}`}
          </p>
        </div>
        {esEntrenador && (
          <div className="flex flex-wrap gap-2">
            {torneo.estado === 'borrador' && (
              <AlertDialog>
                <Button variant="danger-soft">Borrar</Button>
                <AlertDialog.Backdrop>
                  <AlertDialog.Container>
                    <AlertDialog.Dialog className="sm:max-w-sm">
                      <AlertDialog.Header>
                        <AlertDialog.Heading>¿Borrar {torneo.nombre}?</AlertDialog.Heading>
                      </AlertDialog.Header>
                      <AlertDialog.Body>
                        <p>Se borrará el torneo con todas sus inscripciones.</p>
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
            )}
            {siguiente && (
              <AlertDialog>
                <Button>{siguiente}</Button>
                <AlertDialog.Backdrop>
                  <AlertDialog.Container>
                    <AlertDialog.Dialog className="sm:max-w-sm">
                      <AlertDialog.Header>
                        <AlertDialog.Heading>¿{siguiente}?</AlertDialog.Heading>
                      </AlertDialog.Header>
                      <AlertDialog.Body>
                        <p>Este paso no se puede deshacer.</p>
                      </AlertDialog.Body>
                      <AlertDialog.Footer>
                        <Button slot="close" variant="tertiary">
                          Cancelar
                        </Button>
                        <Button slot="close" variant="primary" onPress={avanzar}>
                          {siguiente}
                        </Button>
                      </AlertDialog.Footer>
                    </AlertDialog.Dialog>
                  </AlertDialog.Container>
                </AlertDialog.Backdrop>
              </AlertDialog>
            )}
          </div>
        )}
      </div>

      <ol className="grid w-full grid-cols-6 gap-1">
        {ETAPAS.map(([clave, texto], posicion) => (
          <li key={clave} className="flex min-w-0 flex-col gap-1">
            <span
              className={`h-1.5 rounded-full ${posicion <= etapa ? 'bg-primario' : 'bg-elevada'}`}
            />
            <span
              className={`truncate text-xs ${
                posicion === etapa ? 'font-bold text-tinta' : 'text-tenue'
              }`}
            >
              {texto}
            </span>
          </li>
        ))}
      </ol>

      {esEntrenador && torneo.estado === 'borrador' && (
        <p className="tarjeta w-full text-sm text-tenue">
          Al abrir la inscripción se apuntará a todos los alumnos de las disciplinas elegidas.
        </p>
      )}
      {error && (
        <p className="w-full rounded-2xl bg-primario/10 p-3 text-sm text-primario">{error}</p>
      )}

      {rol === 'alumno' &&
        torneo.inscripciones.map((inscripcion) => (
          <p key={inscripcion.id} className="tarjeta w-full text-tinta">
            Compites con <b>{inscripcion.peso} kg</b> y <b>{inscripcion.edad} años</b>. Si no es
            correcto, avisa a tu entrenador.
          </p>
        ))}

      <Tabs selectedKey={actual} onSelectionChange={setPestana} className="w-full">
        <Tabs.ListContainer>
          <Tabs.List aria-label="Secciones del torneo">
            {pestanas.map((p) => (
              <Tabs.Tab key={p.clave} id={p.clave}>
                {p.texto}
                <Tabs.Indicator />
              </Tabs.Tab>
            ))}
          </Tabs.List>
        </Tabs.ListContainer>

        {esEntrenador && (
          <Tabs.Panel id="inscritos" className="px-0">
            <ul className="grid w-full gap-4 sm:grid-cols-2">
              {torneo.inscripciones.length === 0 && (
                <p className="text-tenue">Se llenará al abrir la inscripción.</p>
              )}
              {torneo.inscripciones.map((inscripcion) => (
                <Inscrito
                  key={inscripcion.id}
                  inscripcion={inscripcion}
                  estadoTorneo={torneo.estado}
                  categorias={torneo.categorias}
                  guardar={guardar}
                />
              ))}
            </ul>
          </Tabs.Panel>
        )}

        <Tabs.Panel id="cuadros" className="flex flex-col gap-4 px-0">
          {torneo.categorias.length === 0 && (
            <p className="tarjeta w-full text-tenue">
              Los cuadros aparecerán cuando se cierre la inscripción
              {rol === 'alumno' && ' y el entrenador los publique'}.
            </p>
          )}
          {torneo.categorias.map((categoria) => (
            <Cuadro
              key={categoria.id}
              categoria={categoria}
              editable={esEntrenador && enJuego}
              salas={salas}
              apuntar={apuntar}
              programar={programar}
            />
          ))}
        </Tabs.Panel>

        <Tabs.Panel id="horario" className="px-0">
          <HorarioTorneo
            torneo={torneo}
            salas={salas}
            esEntrenador={esEntrenador}
            programados={programados}
            guardarHorario={(datos) => enviar(`${ruta}horario/`, 'PUT', datos)}
            programarTodo={() => enviar(`${ruta}programar/`, 'POST')}
          />
        </Tabs.Panel>
      </Tabs>
    </>
  )
}

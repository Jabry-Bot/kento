import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { QRCodeSVG } from 'qrcode.react'
import { AlertDialog, Avatar, Button, ProgressBar } from '@heroui/react'
import { acceder, primerError } from '../api/cliente'

const diaLargo = (fecha) =>
  new Date(fecha).toLocaleDateString('es', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  })

export const Clase = () => {
  const { gimnasioId, claseId } = useParams()
  const clase = useLocation().state?.clase
  const navigate = useNavigate()
  const [codigo, setCodigo] = useState(null)
  const [aviso, setAviso] = useState(null)
  const [alumnos, setAlumnos] = useState([])
  const ruta = `/api/gimnasios/${gimnasioId}/entrenamiento/clases/${claseId}/`

  useEffect(() => {
    const cargar = async () => {
      const respQr = await acceder(`${ruta}qr/`)
      const datosQr = await respQr.json()
      setCodigo(respQr.ok ? datosQr.codigo : null)
      setAviso(respQr.ok ? null : datosQr.error)

      const respLista = await acceder(`${ruta}asistencias/`)
      setAlumnos(await respLista.json())
    }
    cargar()
    const intervalo = setInterval(cargar, 10000)
    return () => clearInterval(intervalo)
  }, [ruta])

  const cambiar = async (alumno) => {
    const resp = await acceder(`${ruta}asistencias/${alumno.id}/`, {
      method: alumno.asistio ? 'DELETE' : 'POST',
    })
    if (resp.ok) {
      setAlumnos(alumnos.map((a) => (a.id === alumno.id ? { ...a, asistio: !a.asistio } : a)))
    }
  }

  const cancelar = async () => {
    const resp = await acceder(`${ruta}cancelar/`, { method: 'POST' })
    if (resp.ok) {
      navigate(`/gimnasios/${gimnasioId}/horario`)
      return
    }
    setAviso(primerError(await resp.json()))
  }

  const enlace = `${window.location.origin}/gimnasios/${gimnasioId}/fichar/${claseId}/${codigo}`
  const presentes = alumnos.filter((a) => a.asistio).length

  return (
    <>
      <Link
        to={`/gimnasios/${gimnasioId}/horario`}
        aria-label="Volver al horario"
        title="Volver al horario"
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
        <div>
          <h1 className="titulo text-4xl">{clase ? clase.disciplina_nombre : 'Clase'}</h1>
          {clase && (
            <p className="text-tenue first-letter:uppercase">
              {diaLargo(clase.fecha)} · {clase.hora_inicio.slice(0, 5)}–{clase.hora_fin.slice(0, 5)}
              {clase.sala_nombre && ` · ${clase.sala_nombre}`}
            </p>
          )}
        </div>
        <AlertDialog>
          <Button variant="danger-soft" size="sm">
            Cancelar clase
          </Button>
          <AlertDialog.Backdrop>
            <AlertDialog.Container>
              <AlertDialog.Dialog className="sm:max-w-sm">
                <AlertDialog.Header>
                  <AlertDialog.Heading>¿Cancelar esta clase?</AlertDialog.Heading>
                </AlertDialog.Header>
                <AlertDialog.Body>
                  <p>Los alumnos la verán tachada en el horario.</p>
                </AlertDialog.Body>
                <AlertDialog.Footer>
                  <Button slot="close" variant="tertiary">
                    Volver
                  </Button>
                  <Button slot="close" variant="danger" onPress={cancelar}>
                    Cancelar clase
                  </Button>
                </AlertDialog.Footer>
              </AlertDialog.Dialog>
            </AlertDialog.Container>
          </AlertDialog.Backdrop>
        </AlertDialog>
      </div>

      <div className="grid w-full items-start gap-4 md:grid-cols-2">
        <section className="tarjeta flex flex-col items-center gap-3 text-center">
          <h2 className="subtitulo">Fichar con el QR</h2>
          {codigo ? (
            <div className="rounded-2xl bg-white p-4">
              <QRCodeSVG value={enlace} size={240} />
            </div>
          ) : (
            <p className="flex h-64 w-full items-center justify-center rounded-2xl bg-elevada p-4 text-tenue">
              {aviso || 'Cargando...'}
            </p>
          )}
          <p className="text-sm text-tenue">
            Los alumnos lo escanean con el móvil. El código cambia cada minuto, así que una foto no
            sirve para fichar después.
          </p>
        </section>

        <section className="tarjeta flex flex-col gap-3">
          <ProgressBar
            value={presentes}
            maxValue={alumnos.length || 1}
            color="success"
            aria-label="Alumnos presentes"
          >
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="subtitulo">Asistencia</h2>
              <span className="text-sm text-tenue">
                <b className="text-tinta">{presentes}</b> de {alumnos.length}
              </span>
            </div>
            <ProgressBar.Track>
              <ProgressBar.Fill />
            </ProgressBar.Track>
          </ProgressBar>
          {alumnos.length === 0 && (
            <p className="text-sm text-tenue">No hay alumnos apuntados a esta disciplina.</p>
          )}
          <ul className="flex flex-col divide-y divide-borde">
            {alumnos.map((alumno) => (
              <li key={alumno.id} className="flex items-center gap-3 py-2.5">
                <Avatar color="accent" size="sm">
                  <Avatar.Fallback>{alumno.first_name[0]}</Avatar.Fallback>
                </Avatar>
                <span className="flex-1 font-semibold text-tinta">
                  {alumno.first_name} {alumno.last_name}
                </span>
                <button
                  onClick={() => cambiar(alumno)}
                  className={`chapa px-3 py-1 ${
                    alumno.asistio ? 'bg-green-500/15 text-green-400' : 'bg-elevada text-tenue'
                  }`}
                >
                  {alumno.asistio ? 'Presente' : 'Falta'}
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  )
}

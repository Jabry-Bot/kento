import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { QRCodeSVG } from 'qrcode.react'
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
    if (!window.confirm('¿Cancelar esta clase?')) return
    const resp = await acceder(`${ruta}cancelar/`, { method: 'POST' })
    if (resp.ok) {
      navigate(`/gimnasios/${gimnasioId}/horario`)
      return
    }
    setAviso(primerError(await resp.json()))
  }

  const enlace = `${window.location.origin}/gimnasios/${gimnasioId}/fichar/${claseId}/${codigo}`
  const presentes = alumnos.filter((a) => a.asistio).length
  const porcentaje = alumnos.length ? (presentes * 100) / alumnos.length : 0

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
          <h1 className="titulo">{clase ? clase.disciplina_nombre : 'Clase'}</h1>
          {clase && (
            <p className="text-tenue first-letter:uppercase">
              {diaLargo(clase.fecha)} · {clase.hora_inicio.slice(0, 5)}–{clase.hora_fin.slice(0, 5)}
              {clase.sala_nombre && ` · ${clase.sala_nombre}`}
            </p>
          )}
        </div>
        <button onClick={cancelar} className="boton-secundario">
          Cancelar clase
        </button>
      </div>

      <div className="grid w-full gap-4 md:grid-cols-2">
        <section className="tarjeta flex flex-col items-center gap-3 text-center">
          <h2 className="subtitulo">Fichar con el QR</h2>
          {codigo ? (
            <div className="rounded-lg border border-borde bg-white p-4">
              <QRCodeSVG value={enlace} size={240} />
            </div>
          ) : (
            <p className="flex h-64 w-full items-center justify-center rounded-lg bg-fondo p-4 text-tenue">
              {aviso || 'Cargando...'}
            </p>
          )}
          <p className="text-sm text-tenue">
            Los alumnos lo escanean con el móvil. El código cambia cada minuto, así que una foto no
            sirve para fichar después.
          </p>
        </section>

        <section className="tarjeta flex flex-col gap-3">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="subtitulo">Asistencia</h2>
            <span className="text-sm text-tenue">
              <b className="text-tinta">{presentes}</b> de {alumnos.length}
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-fondo">
            <div className="h-full rounded-full bg-green-600" style={{ width: `${porcentaje}%` }} />
          </div>
          {alumnos.length === 0 && (
            <p className="text-sm text-tenue">No hay alumnos apuntados a esta disciplina.</p>
          )}
          <ul className="flex flex-col divide-y divide-borde">
            {alumnos.map((alumno) => (
              <li key={alumno.id} className="flex items-center gap-3 py-2">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-secundario text-sm font-bold text-white">
                  {alumno.first_name[0]}
                </span>
                <span className="flex-1 text-tinta">
                  {alumno.first_name} {alumno.last_name}
                </span>
                <button
                  onClick={() => cambiar(alumno)}
                  className={`chapa px-3 py-1 ${
                    alumno.asistio ? 'bg-green-100 text-green-800' : 'bg-fondo text-tenue'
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

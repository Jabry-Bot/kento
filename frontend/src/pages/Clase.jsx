import { useEffect, useState } from 'react'
import { useParams } from 'react-router'
import { QRCodeSVG } from 'qrcode.react'
import { acceder } from '../api/cliente'

export const Clase = () => {
  const { gimnasioId, claseId } = useParams()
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

  const enlace = `${window.location.origin}/gimnasios/${gimnasioId}/fichar/${claseId}/${codigo}`
  const presentes = alumnos.filter((a) => a.asistio).length

  return (
    <>
      <h1 className="text-2xl font-bold text-tinta">Fichaje</h1>
      {codigo ? (
        <div className="rounded bg-white p-4">
          <QRCodeSVG value={enlace} size={260} />
        </div>
      ) : (
        <p className="text-tenue">{aviso}</p>
      )}

      <section className="flex w-full max-w-sm flex-col gap-2">
        <h2 className="text-xl font-bold text-tinta">
          Asistencia ({presentes}/{alumnos.length})
        </h2>
        <ul className="flex flex-col gap-1">
          {alumnos.map((alumno) => (
            <li key={alumno.id} className="rounded border border-borde bg-superficie px-3 py-2">
              <label className="flex items-center gap-3 text-tinta">
                <input type="checkbox" checked={alumno.asistio} onChange={() => cambiar(alumno)} />
                {alumno.first_name} {alumno.last_name}
              </label>
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}

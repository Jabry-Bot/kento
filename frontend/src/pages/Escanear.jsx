import { useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { Scanner } from '@yudiel/react-qr-scanner'

export const Escanear = () => {
  const { gimnasioId, claseId } = useParams()
  const clase = useLocation().state?.clase
  const navigate = useNavigate()
  const [error, setError] = useState(null)

  const leer = ([codigo]) => {
    const ruta = new URL(codigo.rawValue, window.location.origin).pathname
    if (!ruta.startsWith(`/gimnasios/${gimnasioId}/fichar/${claseId}/`)) {
      setError('Este QR no es de esta clase')
      return
    }
    navigate(ruta)
  }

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

      <div>
        <h1 className="titulo">{clase ? clase.disciplina_nombre : 'Fichar'}</h1>
        {clase && (
          <p className="text-tenue">
            {clase.hora_inicio.slice(0, 5)}–{clase.hora_fin.slice(0, 5)}
            {clase.sala_nombre && ` · ${clase.sala_nombre}`}
          </p>
        )}
      </div>

      <section className="tarjeta mx-auto flex w-full max-w-sm flex-col gap-3 text-center">
        <h2 className="subtitulo">Escanea el QR del entrenador</h2>
        <div className="overflow-hidden rounded-lg">
          <Scanner
            onScan={leer}
            onError={() => setError('No se puede abrir la cámara. Revisa los permisos.')}
            formats={['qr_code']}
          />
        </div>
        {error && <p className="text-sm text-primario">{error}</p>}
      </section>
    </>
  )
}

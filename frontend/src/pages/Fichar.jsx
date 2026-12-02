import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { acceder, primerError } from '../api/cliente'

export const Fichar = () => {
  const { gimnasioId, claseId, codigo } = useParams()
  const [resultado, setResultado] = useState({ ok: null, mensaje: 'Fichando...' })

  useEffect(() => {
    const fichar = async () => {
      const resp = await acceder(
        `/api/gimnasios/${gimnasioId}/entrenamiento/clases/${claseId}/fichar/`,
        { method: 'POST', body: JSON.stringify({ codigo }) },
      )
      const datos = await resp.json()
      setResultado({ ok: resp.ok, mensaje: resp.ok ? datos.mensaje : primerError(datos) })
    }
    fichar()
  }, [gimnasioId, claseId, codigo])

  const { ok, mensaje } = resultado
  let color = 'bg-borde'
  if (ok === true) color = 'bg-green-600'
  if (ok === false) color = 'bg-primario'

  return (
    <div className="tarjeta mx-auto flex w-full max-w-sm flex-col items-center gap-4 py-10 text-center">
      <span
        className={`flex h-16 w-16 items-center justify-center rounded-full text-3xl font-bold text-white ${color}`}
      >
        {ok === null ? '…' : ok ? '✓' : '!'}
      </span>
      <h1 className="titulo">{mensaje}</h1>
      <Link to={`/gimnasios/${gimnasioId}`} className="boton">
        Ir al gimnasio
      </Link>
    </div>
  )
}

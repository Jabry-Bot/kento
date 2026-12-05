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
  let color = 'bg-elevada text-tenue'
  if (ok === true) color = 'bg-green-500/15 text-green-400'
  if (ok === false) color = 'bg-primario/15 text-primario'

  return (
    <div className="tarjeta mx-auto flex w-full max-w-sm flex-col items-center gap-4 py-10 text-center">
      <span
        className={`flex h-20 w-20 items-center justify-center rounded-full text-4xl font-bold ${color}`}
      >
        {ok === null ? '…' : ok ? '✓' : '!'}
      </span>
      <h1 className="titulo text-2xl">{mensaje}</h1>
      <Link to={`/gimnasios/${gimnasioId}`} className="boton">
        Ir al gimnasio
      </Link>
    </div>
  )
}

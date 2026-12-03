import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { acceder } from '../api/cliente'
import { dia } from '../utils/fecha'

const NIVELES = {
  alto: { texto: 'Alto', color: 'bg-primario text-white' },
  medio: { texto: 'Medio', color: 'bg-amber-100 text-amber-800' },
}

const Avatar = ({ usuario }) =>
  usuario.foto ? (
    <img src={usuario.foto} alt="" className="h-11 w-11 rounded-full object-cover" />
  ) : (
    <span className="flex h-11 w-11 items-center justify-center rounded-full bg-secundario font-bold text-white">
      {usuario.first_name[0]}
    </span>
  )

export const AQuienAtender = ({ gimnasioId }) => {
  const ruta = `/api/gimnasios/${gimnasioId}/riesgo/`
  const [datos, setDatos] = useState(null)
  const [pestana, setPestana] = useState('riesgo')
  const [cambios, setCambios] = useState(0)
  const [mensaje, setMensaje] = useState(null)

  useEffect(() => {
    const cargar = async () => {
      const resp = await acceder(ruta)
      if (resp.ok) setDatos(await resp.json())
    }
    cargar()
  }, [ruta, cambios])

  if (!datos) return <p className="text-tenue">Calculando el riesgo de abandono...</p>

  const atender = async (fila) => {
    const nota = window.prompt(`Nota sobre ${fila.usuario.first_name} (opcional)`, '')
    if (nota === null) return
    await acceder(`${ruta}${fila.usuario.id}/atendido/`, {
      method: 'POST',
      body: JSON.stringify({ nota }),
    })
    setMensaje(`${fila.usuario.first_name} marcado como atendido durante 14 días`)
    setCambios((anteriores) => anteriores + 1)
  }

  const avisar = async (usuario) => {
    const texto = window.prompt(`Mensaje para ${usuario.first_name}`)
    if (!texto) return
    const resp = await acceder(`/api/gimnasios/${gimnasioId}/avisos/`, {
      method: 'POST',
      body: JSON.stringify({
        titulo: 'Mensaje de tu entrenador',
        texto,
        alumno: usuario.id,
      }),
    })
    if (resp.ok) setMensaje(`Aviso enviado a ${usuario.first_name}`)
  }

  const pestanas = [
    { clave: 'riesgo', texto: `En riesgo (${datos.en_riesgo.length})` },
    { clave: 'motivados', texto: `Motivados (${datos.motivados.length})` },
  ]

  return (
    <section className="flex w-full flex-col gap-3">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <h2 className="text-xl font-bold text-tinta">A quién atender hoy</h2>
        <p className="text-sm text-tenue">
          {datos.alto} en riesgo alto · {datos.medio} en riesgo medio
        </p>
      </div>

      <div className="flex gap-2">
        {pestanas.map((p) => (
          <button
            key={p.clave}
            onClick={() => setPestana(p.clave)}
            className={`rounded-full px-4 py-1 text-sm font-medium ${
              pestana === p.clave ? 'bg-secundario text-white' : 'bg-superficie text-tinta'
            }`}
          >
            {p.texto}
          </button>
        ))}
      </div>
      {mensaje && <p className="text-sm text-green-700">{mensaje}</p>}

      {pestana === 'riesgo' && datos.en_riesgo.length === 0 && (
        <p className="rounded-lg border border-borde bg-superficie p-4 text-tenue">
          Nadie en riesgo ahora mismo.
        </p>
      )}
      {pestana === 'riesgo' &&
        datos.en_riesgo.map((fila) => (
          <article
            key={fila.usuario.id}
            className="flex flex-col gap-3 rounded-lg border border-borde bg-superficie p-4 sm:flex-row sm:items-center"
          >
            <Avatar usuario={fila.usuario} />
            <div className="flex flex-1 flex-col gap-1">
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  to={`/gimnasios/${gimnasioId}/alumnos/${fila.usuario.id}`}
                  className="font-bold text-tinta hover:text-primario"
                >
                  {fila.usuario.first_name} {fila.usuario.last_name}
                </Link>
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-bold ${NIVELES[fila.nivel].color}`}
                >
                  {NIVELES[fila.nivel].texto} · {fila.puntuacion}
                </span>
                {fila.cinturon && (
                  <span className="flex items-center gap-1 text-sm text-tenue">
                    <span
                      className="h-3 w-3 rounded-full border border-borde"
                      style={{
                        backgroundColor: fila.cinturon.color || 'transparent',
                      }}
                    />
                    {fila.cinturon.nombre}
                  </span>
                )}
              </div>
              <p className="text-sm text-tinta">{Object.values(fila.motivos).join(' · ')}</p>
              <p className="text-sm text-tenue">
                {fila.ultima_clase
                  ? `Última clase: ${dia(fila.ultima_clase)}`
                  : 'Aún no ha venido a ninguna clase'}
              </p>
            </div>
            <div className="flex flex-wrap gap-3 text-sm">
              <Link
                to={`/gimnasios/${gimnasioId}/alumnos/${fila.usuario.id}`}
                className="text-primario underline"
              >
                Ver ficha
              </Link>
              <button onClick={() => avisar(fila.usuario)} className="text-primario underline">
                Enviar aviso
              </button>
              <button onClick={() => atender(fila)} className="text-tenue underline">
                Marcar atendido
              </button>
            </div>
          </article>
        ))}

      {pestana === 'motivados' && datos.motivados.length === 0 && (
        <p className="rounded-lg border border-borde bg-superficie p-4 text-tenue">
          Nadie tiene un examen cerca ni está listo para el siguiente cinturón.
        </p>
      )}
      {pestana === 'motivados' &&
        datos.motivados.map((fila) => (
          <article
            key={fila.usuario.id}
            className="flex items-center gap-3 rounded-lg border border-borde bg-superficie p-4"
          >
            <Avatar usuario={fila.usuario} />
            <div className="flex flex-1 flex-col">
              <span className="font-bold text-tinta">
                {fila.usuario.first_name} {fila.usuario.last_name}
              </span>
              <span className="text-sm text-tenue">{fila.clases_semana} clases esta semana</span>
            </div>
            <span className="rounded-full bg-green-100 px-3 py-1 text-sm font-medium text-green-800">
              {fila.texto}
            </span>
          </article>
        ))}
    </section>
  )
}

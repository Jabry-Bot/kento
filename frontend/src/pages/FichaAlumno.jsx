import { useEffect, useState } from 'react'
import { Link, useOutletContext, useParams } from 'react-router'
import { acceder } from '../api/cliente'
import { ObjetivosDisciplina } from '../components/ObjetivosDisciplina'
import { useSesion } from '../stores/useSesion'
import { dia } from '../utils/fecha'

const SEXOS = { H: 'Hombre', M: 'Mujer' }

const MOTIVOS = {
  inicial: 'Alta en la disciplina',
  examen: 'Examen',
  federacion: 'Examen de federación',
  entrenador: 'Decisión del entrenador',
  importado: 'Importado',
}

const NIVELES = {
  alto: 'bg-primario text-white',
  medio: 'bg-amber-100 text-amber-800',
}

export const FichaAlumno = () => {
  const { gimnasioId, usuarioId: delEnlace } = useParams()
  const gimnasio = useOutletContext()
  const yo = useSesion((sesion) => sesion.usuario)
  const usuarioId = delEnlace ?? yo?.id
  const [alumno, setAlumno] = useState(null)
  const [cambios, setCambios] = useState(0)

  useEffect(() => {
    if (!usuarioId) return
    const cargar = async () => {
      const resp = await acceder(`/api/gimnasios/${gimnasioId}/alumnos/${usuarioId}/`)
      setAlumno(resp.ok ? await resp.json() : false)
    }
    cargar()
  }, [gimnasioId, usuarioId, cambios])

  if (alumno === null) return <p className="text-tenue">Cargando...</p>
  if (alumno === false) return <p className="text-tenue">No se puede ver esta ficha</p>

  const { usuario, ficha, asistencia, combates, riesgo } = alumno
  const editable = Boolean(gimnasio) && gimnasio.rol !== 'alumno'
  const datos = [
    ficha.edad && `${ficha.edad} años`,
    ficha.sexo && SEXOS[ficha.sexo],
    ficha.peso && `${ficha.peso} kg`,
  ].filter(Boolean)
  const desde = new Date(alumno.fecha_alta).toLocaleDateString('es', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
  const disputados = combates.victorias + combates.derrotas

  const cifras = [
    {
      titulo: 'Asistencia',
      valor: asistencia.ultimo_mes,
      detalle: asistencia.ultima
        ? `clases en 30 días · última el ${dia(asistencia.ultima)}`
        : 'Aún no ha venido a ninguna clase',
    },
    {
      titulo: 'Combates',
      valor: `${combates.victorias} – ${combates.derrotas}`,
      detalle: disputados ? `victorias y derrotas en ${disputados} combates` : 'Sin combates todavía',
    },
  ]
  if (riesgo) {
    cifras.push({
      titulo: 'Riesgo de abandono',
      valor: `${riesgo.nivel[0].toUpperCase()}${riesgo.nivel.slice(1)} · ${riesgo.puntuacion}`,
      detalle: Object.values(riesgo.motivos).join(' · ') || 'Sin motivos de preocupación',
    })
  }

  return (
    <>
      {delEnlace && (
        <Link
          to={`/gimnasios/${gimnasioId}/alumnos`}
          aria-label="Volver a alumnos"
          title="Volver a alumnos"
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
      )}

      <section className="flex w-full flex-wrap items-center gap-4">
        {usuario.foto ? (
          <img src={usuario.foto} alt="" className="h-20 w-20 rounded-full object-cover" />
        ) : (
          <span className="flex h-20 w-20 items-center justify-center rounded-full bg-secundario text-3xl font-bold text-white">
            {usuario.first_name[0]}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <h1 className="titulo">
            {usuario.first_name} {usuario.last_name}
          </h1>
          <p className="text-tenue">{usuario.email}</p>
          <p className="text-sm text-tenue">
            {datos.length ? datos.join(' · ') : 'Ficha sin rellenar'} · En el gimnasio desde el{' '}
            {desde}
          </p>
        </div>
        {riesgo && riesgo.nivel !== 'bajo' && (
          <span className={`chapa ${NIVELES[riesgo.nivel]}`}>
            Riesgo {riesgo.nivel} · {riesgo.puntuacion}
          </span>
        )}
      </section>

      <div className={`grid w-full gap-3 ${riesgo ? 'sm:grid-cols-3' : 'sm:grid-cols-2'}`}>
        {cifras.map((cifra) => (
          <div key={cifra.titulo} className="tarjeta flex flex-col gap-1">
            <p className="text-sm text-tenue">{cifra.titulo}</p>
            <p className="text-2xl font-bold text-tinta">{cifra.valor}</p>
            <p className="text-sm text-tenue">{cifra.detalle}</p>
          </div>
        ))}
      </div>

      {alumno.disciplinas.length === 0 && (
        <p className="tarjeta w-full text-tenue">No está apuntado a ninguna disciplina.</p>
      )}
      {alumno.disciplinas.map((disciplina) => (
        <ObjetivosDisciplina
          key={disciplina.id}
          gimnasioId={gimnasioId}
          disciplina={disciplina}
          usuarioId={usuario.id}
          editable={editable}
          alSubir={() => setCambios(cambios + 1)}
        />
      ))}

      <div className="grid w-full items-start gap-4 lg:grid-cols-2">
        <section className="tarjeta flex flex-col gap-3">
          <h2 className="subtitulo">Historial de grados</h2>
          {alumno.grados.length === 0 && (
            <p className="text-sm text-tenue">Todavía no tiene ningún grado.</p>
          )}
          <ol className="flex flex-col divide-y divide-borde">
            {alumno.grados.map((grado) => (
              <li key={grado.id} className="flex items-center gap-3 py-2.5">
                <span
                  className="h-3 w-3 shrink-0 rounded-full border border-borde"
                  style={{ backgroundColor: grado.color || 'transparent' }}
                />
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-tinta">
                    {grado.grado}{' '}
                    <span className="font-normal text-tenue">· {grado.disciplina}</span>
                  </p>
                  <p className="text-sm text-tenue">{MOTIVOS[grado.motivo]}</p>
                </div>
                <span className="text-sm text-tenue">{dia(grado.fecha)}</span>
              </li>
            ))}
          </ol>
        </section>

        <section className="tarjeta flex flex-col gap-3">
          <h2 className="subtitulo">Amonestaciones</h2>
          {alumno.amonestaciones.length === 0 && (
            <p className="text-sm text-tenue">No tiene amonestaciones.</p>
          )}
          <ul className="flex flex-col divide-y divide-borde">
            {alumno.amonestaciones.map((amonestacion) => (
              <li key={amonestacion.id} className="flex items-start gap-3 py-2.5">
                <span
                  className={`chapa ${
                    amonestacion.gravedad === 'grave'
                      ? 'bg-red-100 text-red-800'
                      : 'bg-fondo text-tenue'
                  }`}
                >
                  {amonestacion.gravedad === 'grave' ? 'Grave' : 'Leve'}
                </span>
                <p className="flex-1 text-sm text-tinta">{amonestacion.motivo}</p>
                <span className="text-sm text-tenue">{dia(amonestacion.fecha)}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  )
}

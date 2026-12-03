import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { acceder } from '../api/cliente'

const SEXOS = { H: 'Hombre', M: 'Mujer' }

const resumenFicha = (ficha) => {
  const partes = []
  if (ficha.edad) partes.push(`${ficha.edad} años`)
  if (ficha.sexo) partes.push(SEXOS[ficha.sexo])
  if (ficha.peso) partes.push(`${ficha.peso} kg`)
  return partes.length === 0 ? 'Ficha sin rellenar' : partes.join(' · ')
}

export const Miembros = ({ gimnasioId, equipo = false }) => {
  const [miembros, setMiembros] = useState([])
  const [busqueda, setBusqueda] = useState('')
  const ruta = `/api/gimnasios/${gimnasioId}/miembros/`
  const rutaLista = equipo ? `/api/gimnasios/${gimnasioId}/equipo/` : ruta

  useEffect(() => {
    const cargarMiembros = async () => {
      const resp = await acceder(rutaLista)
      setMiembros(await resp.json())
    }
    cargarMiembros()
  }, [rutaLista])

  const darBaja = async (miembro) => {
    if (!window.confirm(`Esta a punto de dar de baja a ${miembro.usuario.first_name}`)) return

    const resp = await acceder(`${ruta}${miembro.id}/`, { method: 'DELETE' })

    if (resp.ok) setMiembros(miembros.filter((m) => m.id !== miembro.id))
  }

  const visibles = miembros.filter((m) =>
    `${m.usuario.first_name} ${m.usuario.last_name}`.toLowerCase().includes(busqueda.toLowerCase())
  )

  return (
    <section className="tarjeta flex w-full flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="subtitulo">
          {equipo ? 'Equipo' : 'Alumnos'}{' '}
          <span className="font-normal text-tenue">({miembros.length})</span>
        </h2>
        {!equipo && (
          <input
            type="search"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar por nombre"
            className="campo sm:w-56"
          />
        )}
      </div>

      {visibles.length === 0 && (
        <p className="text-sm text-tenue">
          {busqueda ? 'Nadie coincide con la búsqueda.' : 'Todavía no hay nadie.'}
        </p>
      )}
      <ul className="flex flex-col divide-y divide-borde">
        {visibles.map((miembro) => (
          <li key={miembro.id} className="flex items-center gap-3 py-2.5">
            {miembro.usuario.foto ? (
              <img
                src={miembro.usuario.foto}
                alt=""
                className="h-10 w-10 shrink-0 rounded-full object-cover"
              />
            ) : (
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-fondo font-bold text-tinta">
                {miembro.usuario.first_name[0]}
              </span>
            )}
            <div className="min-w-0 flex-1">
              {equipo ? (
                <p className="truncate font-medium text-tinta">
                  {miembro.usuario.first_name} {miembro.usuario.last_name}
                </p>
              ) : (
                <Link
                  to={`/gimnasios/${gimnasioId}/alumnos/${miembro.usuario.id}`}
                  className="block truncate font-medium text-tinta hover:text-primario"
                >
                  {miembro.usuario.first_name} {miembro.usuario.last_name}
                </Link>
              )}
              <p className="truncate text-sm text-tenue first-letter:uppercase">
                {equipo ? miembro.rol : resumenFicha(miembro.ficha)}
              </p>
            </div>
            {(equipo || miembro.rol === 'alumno') && (
              <button
                onClick={() => darBaja(miembro)}
                className="text-sm font-medium text-tenue hover:text-primario"
              >
                Dar de baja
              </button>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}

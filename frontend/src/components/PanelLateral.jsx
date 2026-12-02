import { Link } from 'react-router'
import { useSesion } from '../stores/useSesion'
import { GENERALES } from '../utils/secciones'
import { EnlaceMenu } from './EnlaceMenu'

export const PanelLateral = ({ gimnasio, secciones }) => {
  const logout = useSesion((sesion) => sesion.logout)

  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col bg-secundario text-white md:flex">
      <Link to="/" className="px-6 py-5 text-2xl font-bold tracking-wide text-primario">
        Kento
      </Link>

      {gimnasio && (
        <div className="mx-3 mb-4 flex items-center gap-3 rounded-lg bg-white/5 p-3">
          {gimnasio.logo ? (
            <img src={gimnasio.logo} alt="" className="h-10 w-10 rounded object-cover" />
          ) : (
            <span className="flex h-10 w-10 items-center justify-center rounded bg-primario font-bold">
              {gimnasio.nombre[0]}
            </span>
          )}
          <div className="min-w-0">
            <p className="truncate font-bold">{gimnasio.nombre}</p>
            <p className="text-sm capitalize text-white/60">{gimnasio.rol}</p>
          </div>
        </div>
      )}

      <nav className="flex flex-1 flex-col gap-1 overflow-y-auto px-3">
        {secciones.map((seccion) => (
          <EnlaceMenu key={seccion.a} seccion={seccion} />
        ))}
      </nav>

      <div className="flex flex-col gap-1 border-t border-white/10 px-3 py-4">
        {GENERALES.map((seccion) => (
          <EnlaceMenu key={seccion.a} seccion={seccion} />
        ))}
        <button
          onClick={logout}
          className="flex items-center gap-3 rounded-md px-3 py-2 font-medium text-white/70 hover:bg-white/10 hover:text-white"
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
            <path d="M9 4H5v16h4M14 8l4 4-4 4M18 12H9" />
          </svg>
          Cerrar sesión
        </button>
      </div>
    </aside>
  )
}

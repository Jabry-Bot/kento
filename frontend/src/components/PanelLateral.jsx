import { Link } from 'react-router'
import { Avatar } from '@heroui/react'
import { useSesion } from '../stores/useSesion'
import { GENERALES } from '../utils/secciones'
import { EnlaceMenu } from './EnlaceMenu'

export const PanelLateral = ({ gimnasio, secciones }) => {
  const logout = useSesion((sesion) => sesion.logout)

  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-borde bg-fondo md:flex">
      <Link to="/" className="px-6 py-6 text-2xl font-extrabold tracking-tight text-tinta">
        Kento<span className="text-primario">.</span>
      </Link>

      {gimnasio && (
        <div className="mx-3 mb-4 flex items-center gap-3 rounded-2xl bg-superficie p-3">
          <Avatar color="accent">
            <Avatar.Image src={gimnasio.logo} alt="" />
            <Avatar.Fallback>{gimnasio.nombre[0]}</Avatar.Fallback>
          </Avatar>
          <div className="min-w-0">
            <p className="truncate font-bold text-tinta">{gimnasio.nombre}</p>
            <p className="text-sm capitalize text-tenue">{gimnasio.rol}</p>
          </div>
        </div>
      )}

      <nav className="flex flex-1 flex-col gap-1 overflow-y-auto px-3">
        {secciones.map((seccion) => (
          <EnlaceMenu key={seccion.a} seccion={seccion} />
        ))}
      </nav>

      <div className="flex flex-col gap-1 border-t border-borde px-3 py-4">
        {GENERALES.map((seccion) => (
          <EnlaceMenu key={seccion.a} seccion={seccion} />
        ))}
        <button
          onClick={logout}
          className="flex items-center gap-3 rounded-xl px-3 py-2.5 font-medium text-tenue hover:bg-superficie hover:text-tinta"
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

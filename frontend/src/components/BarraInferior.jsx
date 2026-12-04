import { useState } from 'react'
import { NavLink } from 'react-router'
import { useSesion } from '../stores/useSesion'
import { GENERALES } from '../utils/secciones'
import { EnlaceMenu } from './EnlaceMenu'

export const BarraInferior = ({ secciones }) => {
  const logout = useSesion((sesion) => sesion.logout)
  const [abierta, setAbierta] = useState(false)
  const principales = secciones.length ? secciones.slice(0, 4) : GENERALES
  const resto = secciones.length ? [...secciones.slice(4), ...GENERALES] : []
  const cerrar = () => setAbierta(false)

  return (
    <>
      {abierta && (
        <div className="fixed inset-0 z-30 bg-black/60 md:hidden" onClick={cerrar}>
          <nav
            onClick={(e) => e.stopPropagation()}
            className="absolute inset-x-0 bottom-16 flex flex-col gap-1 rounded-t-3xl border-t border-borde bg-superficie p-3"
          >
            {resto.map((seccion) => (
              <EnlaceMenu key={seccion.a} seccion={seccion} alPulsar={cerrar} />
            ))}
            <button
              onClick={logout}
              className="flex items-center gap-3 rounded-xl px-3 py-2.5 font-medium text-tenue"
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
          </nav>
        </div>
      )}

      <nav className="fixed inset-x-0 bottom-0 z-40 flex h-16 border-t border-borde bg-fondo/90 backdrop-blur md:hidden">
        {principales.map((seccion) => (
          <NavLink
            key={seccion.a}
            to={seccion.a}
            end={seccion.fin}
            onClick={cerrar}
            className={({ isActive }) =>
              `flex flex-1 flex-col items-center justify-center gap-1 text-xs ${
                isActive ? 'text-primario' : 'text-tenue'
              }`
            }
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
              <path d={seccion.trazo} />
            </svg>
            {seccion.texto}
          </NavLink>
        ))}
        <button
          onClick={() => setAbierta(!abierta)}
          className={`flex flex-1 flex-col items-center justify-center gap-1 text-xs ${
            abierta ? 'text-primario' : 'text-tenue'
          }`}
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
            <path d="M4 6h16M4 12h16M4 18h16" />
          </svg>
          Más
        </button>
      </nav>
    </>
  )
}

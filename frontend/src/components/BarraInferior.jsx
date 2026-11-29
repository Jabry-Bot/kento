import { useState } from 'react'
import { NavLink } from 'react-router'
import { useSesion } from '../stores/useSesion'
import { GENERALES } from '../utils/secciones'
import { EnlaceMenu } from './EnlaceMenu'
import { Icono } from './Icono'

export const BarraInferior = ({ secciones }) => {
  const logout = useSesion((sesion) => sesion.logout)
  const [abierta, setAbierta] = useState(false)
  const principales = secciones.length ? secciones.slice(0, 4) : GENERALES
  const resto = secciones.length ? [...secciones.slice(4), ...GENERALES] : []
  const cerrar = () => setAbierta(false)

  return (
    <>
      {abierta && (
        <div className="fixed inset-0 z-30 bg-black/40 md:hidden" onClick={cerrar}>
          <nav
            onClick={(e) => e.stopPropagation()}
            className="absolute inset-x-0 bottom-16 flex flex-col gap-1 rounded-t-xl bg-secundario p-3"
          >
            {resto.map((seccion) => (
              <EnlaceMenu key={seccion.a} seccion={seccion} alPulsar={cerrar} />
            ))}
            <button
              onClick={logout}
              className="flex items-center gap-3 rounded-md px-3 py-2 font-medium text-white/70"
            >
              <Icono nombre="salir" />
              Cerrar sesión
            </button>
          </nav>
        </div>
      )}

      <nav className="fixed inset-x-0 bottom-0 z-40 flex h-16 bg-secundario md:hidden">
        {principales.map((seccion) => (
          <NavLink
            key={seccion.a}
            to={seccion.a}
            end={seccion.fin}
            onClick={cerrar}
            className={({ isActive }) =>
              `flex flex-1 flex-col items-center justify-center gap-1 text-xs ${
                isActive ? 'text-primario' : 'text-white/70'
              }`
            }
          >
            <Icono nombre={seccion.icono} />
            {seccion.texto}
          </NavLink>
        ))}
        <button
          onClick={() => setAbierta(!abierta)}
          className={`flex flex-1 flex-col items-center justify-center gap-1 text-xs ${
            abierta ? 'text-primario' : 'text-white/70'
          }`}
        >
          <Icono nombre="mas" />
          Más
        </button>
      </nav>
    </>
  )
}

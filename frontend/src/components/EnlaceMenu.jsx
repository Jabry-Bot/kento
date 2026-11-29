import { NavLink } from 'react-router'
import { Icono } from './Icono'

export const EnlaceMenu = ({ seccion, alPulsar }) => (
  <NavLink
    to={seccion.a}
    end={seccion.fin}
    onClick={alPulsar}
    className={({ isActive }) =>
      `flex items-center gap-3 rounded-md px-3 py-2 font-medium ${
        isActive ? 'bg-primario text-white' : 'text-white/70 hover:bg-white/10 hover:text-white'
      }`
    }
  >
    <Icono nombre={seccion.icono} />
    {seccion.texto}
  </NavLink>
)

import { NavLink } from 'react-router'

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
)

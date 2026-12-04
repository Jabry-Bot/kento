import { NavLink } from 'react-router'

export const EnlaceMenu = ({ seccion, alPulsar }) => (
  <NavLink
    to={seccion.a}
    end={seccion.fin}
    onClick={alPulsar}
    className={({ isActive }) =>
      `flex items-center gap-3 rounded-xl px-3 py-2.5 font-medium ${
        isActive ? 'bg-elevada text-tinta' : 'text-tenue hover:bg-superficie hover:text-tinta'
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

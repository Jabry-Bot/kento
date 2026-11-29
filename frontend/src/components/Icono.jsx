const ICONOS = {
  inicio: ['M3 10.5 12 3l9 7.5', 'M5 9.5V21h14V9.5', 'M10 21v-6h4v6'],
  alumnos: [
    'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
    'M2 21a7 7 0 0 1 14 0',
    'M16 3.5a4 4 0 0 1 0 7.5',
    'M22 21a7 7 0 0 0-4-6.3',
  ],
  horario: ['M4 5h16v16H4z', 'M4 10h16', 'M8 3v4', 'M16 3v4'],
  temario: ['M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z', 'M5 17a3 3 0 0 1 3-3h11'],
  examenes: [
    'M12 22a6 6 0 1 0 0-12 6 6 0 0 0 0 12z',
    'M8.5 11 6 3h4l2 5',
    'M15.5 11 18 3h-4l-2 5',
  ],
  torneos: [
    'M7 4h10v5a5 5 0 0 1-10 0z',
    'M7 6H4a3 3 0 0 0 3 4',
    'M17 6h3a3 3 0 0 1-3 4',
    'M12 14v4',
    'M8 21h8',
  ],
  avisos: ['M3 10v4h4l6 4V6l-6 4z', 'M17 9a4 4 0 0 1 0 6'],
  ajustes: ['M4 6h10', 'M18 6h2', 'M16 4v4', 'M4 12h4', 'M12 12h8', 'M10 10v4', 'M4 18h12', 'M18 16v4'],
  gimnasios: ['M3 21h18', 'M5 21V7l7-4 7 4v14', 'M9 21v-6h6v6'],
  perfil: ['M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', 'M4 21a8 8 0 0 1 16 0'],
  salir: ['M9 4H5v16h4', 'M14 8l4 4-4 4', 'M18 12H9'],
  mas: ['M4 6h16', 'M4 12h16', 'M4 18h16'],
}

export const Icono = ({ nombre, className = 'h-5 w-5' }) => (
  <svg
    viewBox="0 0 24 24"
    className={className}
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    {ICONOS[nombre].map((trazo) => (
      <path key={trazo} d={trazo} />
    ))}
  </svg>
)

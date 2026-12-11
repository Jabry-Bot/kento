const TODOS = ['propietario', 'entrenador', 'alumno']
const EQUIPO = ['propietario', 'entrenador']

const SECCIONES = [
  {
    ruta: '',
    texto: 'Resumen',
    trazo: 'M3 10.5 12 3l9 7.5M5 9.5V21h14V9.5M10 21v-6h4v6',
    roles: TODOS,
  },
  {
    ruta: 'progreso',
    texto: 'Progreso',
    trazo: 'M3 21h18M7 17v-5M12 17V7M17 17v-8',
    roles: ['alumno'],
  },
  {
    ruta: 'alumnos',
    texto: 'Alumnos',
    trazo:
      'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21a7 7 0 0 1 14 0M16 3.5a4 4 0 0 1 0 7.5M22 21a7 7 0 0 0-4-6.3',
    roles: EQUIPO,
  },
  { ruta: 'horario', texto: 'Horario', trazo: 'M4 5h16v16H4zM4 10h16M8 3v4M16 3v4', roles: TODOS },
  {
    ruta: 'torneos',
    texto: 'Torneos',
    trazo: 'M7 4h10v5a5 5 0 0 1-10 0zM7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4M12 14v4M8 21h8',
    roles: TODOS,
  },
  {
    ruta: 'combates',
    texto: 'Combates',
    trazo:
      'M14.5 17.5 3 6V3h3l11.5 11.5M13 19l6-6M16 16l4 4M19 21l2-2M14.5 6.5 18 3h3v3l-3.5 3.5M5 14l4 4M7 17l-3 3M3 19l2 2',
    roles: TODOS,
  },
  {
    ruta: 'examenes',
    texto: 'Exámenes',
    trazo: 'M12 22a6 6 0 1 0 0-12 6 6 0 0 0 0 12zM8.5 11 6 3h4l2 5M15.5 11 18 3h-4l-2 5',
    roles: TODOS,
  },
  {
    ruta: 'temario',
    texto: 'Temario',
    trazo: 'M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h11',
    roles: EQUIPO,
  },
  {
    ruta: 'avisos',
    texto: 'Avisos',
    trazo: 'M3 10v4h4l6 4V6l-6 4zM17 9a4 4 0 0 1 0 6',
    roles: EQUIPO,
  },
  {
    ruta: 'gestion',
    texto: 'Gestión',
    trazo: 'M4 6h10M18 6h2M16 4v4M4 12h4M12 12h8M10 10v4M4 18h12M18 16v4',
    roles: ['propietario'],
  },
]

export const GENERALES = [
  { a: '/', texto: 'Mis gimnasios', trazo: 'M3 21h18M5 21V7l7-4 7 4v14M9 21v-6h6v6', fin: true },
  {
    a: '/perfil',
    texto: 'Mi perfil',
    trazo: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0',
  },
]

export const seccionesDe = (gimnasio) => {
  if (!gimnasio) return []
  const base = `/gimnasios/${gimnasio.id}`
  return SECCIONES.filter((seccion) => seccion.roles.includes(gimnasio.rol)).map((seccion) => ({
    ...seccion,
    a: seccion.ruta ? `${base}/${seccion.ruta}` : base,
    fin: !seccion.ruta,
  }))
}

const TODOS = ['propietario', 'entrenador', 'alumno']
const EQUIPO = ['propietario', 'entrenador']

const SECCIONES = [
  { ruta: '', texto: 'Resumen', icono: 'inicio', roles: TODOS },
  { ruta: 'alumnos', texto: 'Alumnos', icono: 'alumnos', roles: EQUIPO },
  { ruta: 'horario', texto: 'Horario', icono: 'horario', roles: TODOS },
  { ruta: 'torneos', texto: 'Torneos', icono: 'torneos', roles: TODOS },
  { ruta: 'examenes', texto: 'Exámenes', icono: 'examenes', roles: TODOS },
  { ruta: 'temario', texto: 'Temario', icono: 'temario', roles: EQUIPO },
  { ruta: 'avisos', texto: 'Avisos', icono: 'avisos', roles: EQUIPO },
  { ruta: 'gestion', texto: 'Gestión', icono: 'ajustes', roles: ['propietario'] },
]

export const GENERALES = [
  { a: '/', texto: 'Mis gimnasios', icono: 'gimnasios', fin: true },
  { a: '/perfil', texto: 'Mi perfil', icono: 'perfil' },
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

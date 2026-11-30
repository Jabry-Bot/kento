export const ESTADOS_TORNEO = {
  borrador: 'Borrador',
  inscripcion: 'Inscripción abierta',
  revision: 'En revisión',
  publicado: 'Cuadros publicados',
  en_curso: 'En curso',
  finalizado: 'Finalizado',
}

export const ETAPAS = [
  ['borrador', 'Borrador'],
  ['inscripcion', 'Inscripción'],
  ['revision', 'Revisión'],
  ['publicado', 'Publicado'],
  ['en_curso', 'En curso'],
  ['finalizado', 'Final'],
]

export const COLOR_ESTADO = {
  borrador: 'bg-fondo text-tenue',
  inscripcion: 'bg-blue-100 text-blue-800',
  revision: 'bg-amber-100 text-amber-800',
  publicado: 'bg-green-100 text-green-800',
  en_curso: 'bg-primario text-white',
  finalizado: 'bg-secundario text-white',
}

export const COLOR_PUESTO = {
  oro: 'bg-yellow-300 text-yellow-950',
  plata: 'bg-gray-200 text-gray-800',
  bronce: 'bg-orange-200 text-orange-900',
}

export const SIGUIENTE_PASO = {
  borrador: 'Abrir inscripción',
  inscripcion: 'Cerrar inscripción y hacer categorías',
  revision: 'Publicar cuadros',
  publicado: 'Finalizar torneo',
  en_curso: 'Finalizar torneo',
}

export const METODOS = {
  puntos: 'Puntos',
  ko: 'KO',
  descalificacion: 'Descalificación',
  abandono: 'Abandono',
}

export const PUESTOS = { oro: 'Oro', plata: 'Plata', bronce: 'Bronce' }

export const nombreRonda = (ronda, ultima) => {
  if (ronda === ultima) return 'Final'
  if (ronda === ultima - 1) return 'Semifinales'
  if (ronda === ultima - 2) return 'Cuartos de final'
  return `Ronda ${ronda}`
}

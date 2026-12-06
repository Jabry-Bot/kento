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
  borrador: 'default',
  inscripcion: 'warning',
  revision: 'warning',
  publicado: 'success',
  en_curso: 'danger',
  finalizado: 'default',
}

export const COLOR_PUESTO = {
  oro: 'bg-yellow-400/15 text-yellow-300',
  plata: 'bg-gray-300/15 text-gray-200',
  bronce: 'bg-orange-400/15 text-orange-300',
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

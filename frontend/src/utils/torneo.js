export const ESTADOS_TORNEO = {
  borrador: 'Borrador',
  inscripcion: 'Inscripción abierta',
  revision: 'En revisión',
  publicado: 'Cuadros publicados',
  en_curso: 'En curso',
  finalizado: 'Finalizado',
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

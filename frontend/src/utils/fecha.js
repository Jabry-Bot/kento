export const cuando = (fecha) =>
  new Date(fecha).toLocaleString('es', { dateStyle: 'medium', timeStyle: 'short' })

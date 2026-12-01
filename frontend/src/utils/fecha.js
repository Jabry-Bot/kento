export const cuando = (fecha) =>
  new Date(fecha).toLocaleString('es', { dateStyle: 'medium', timeStyle: 'short' })

export const dia = (fecha) =>
  new Date(fecha).toLocaleDateString('es', { dateStyle: 'medium', timeZone: 'UTC' })

export const diaCorto = (fecha) =>
  new Date(fecha).toLocaleDateString('es', { day: 'numeric', month: 'short' })

export const paraInput = (fecha) => {
  if (!fecha) return ''
  const local = new Date(fecha)
  local.setMinutes(local.getMinutes() - local.getTimezoneOffset())
  return local.toISOString().slice(0, 16)
}

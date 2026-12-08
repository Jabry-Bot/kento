import { useEffect, useState } from 'react'
import { AlertDialog, Button, Card, Chip } from '@heroui/react'
import { acceder, primerError } from '../api/cliente'
import { useForm } from '../hooks/useForm'

export const Amonestaciones = ({ gimnasioId, rol }) => {
  const [amonestaciones, setAmonestaciones] = useState([])
  const [alumnos, setAlumnos] = useState([])
  const [error, setError] = useState(null)
  const [aQuitar, setAQuitar] = useState(null)
  const { alumno, motivo, gravedad, formState, onInputChange, onResetForm } = useForm({
    alumno: '',
    motivo: '',
    gravedad: 'leve',
  })
  const ruta = `/api/gimnasios/${gimnasioId}/`
  const esEntrenador = rol !== 'alumno'

  useEffect(() => {
    const cargar = async () => {
      const resp = await acceder(ruta + 'amonestaciones/')
      setAmonestaciones(await resp.json())

      if (esEntrenador) {
        const resp = await acceder(ruta + 'miembros/')
        const miembros = await resp.json()
        setAlumnos(miembros)
      }
    }
    cargar()
  }, [ruta, esEntrenador])

  const poner = async (e) => {
    e.preventDefault()
    setError(null)

    const resp = await acceder(ruta + 'amonestaciones/', {
      method: 'POST',
      body: JSON.stringify(formState),
    })
    const data = await resp.json()

    if (!resp.ok) {
      setError(primerError(data))
      return
    }

    setAmonestaciones([data, ...amonestaciones])
    onResetForm()
  }

  const borrar = async () => {
    const amonestacion = aQuitar
    setAQuitar(null)
    const resp = await acceder(ruta + `amonestaciones/${amonestacion.id}/`, { method: 'DELETE' })
    if (resp.ok) setAmonestaciones(amonestaciones.filter((a) => a.id !== amonestacion.id))
  }

  return (
    <Card className="w-full">
      <Card.Header>
        <Card.Title className="text-lg">
          {esEntrenador ? 'Amonestaciones' : 'Mis amonestaciones'}
        </Card.Title>
      </Card.Header>
      <Card.Content className="gap-3">
        {esEntrenador && (
          <form onSubmit={poner} className="flex flex-col gap-3">
            <label className="etiqueta">
              Alumno
              <select
                name="alumno"
                value={alumno}
                onChange={onInputChange}
                required
                className="campo"
              >
                <option value="">Elige uno</option>
                {alumnos.map((m) => (
                  <option key={m.id} value={m.usuario.id}>
                    {m.usuario.first_name} {m.usuario.last_name}
                  </option>
                ))}
              </select>
            </label>
            <label className="etiqueta">
              Motivo
              <input
                name="motivo"
                value={motivo}
                onChange={onInputChange}
                maxLength={255}
                required
                className="campo"
              />
            </label>
            <div className="flex items-end gap-2">
              <label className="etiqueta flex-1">
                Gravedad
                <select name="gravedad" value={gravedad} onChange={onInputChange} className="campo">
                  <option value="leve">Leve</option>
                  <option value="grave">Grave</option>
                </select>
              </label>
              <Button type="submit">Registrar</Button>
            </div>
          </form>
        )}

        {error && <p className="text-sm text-primario">{error}</p>}

        {amonestaciones.length === 0 && (
          <p className="text-sm text-tenue">No hay amonestaciones.</p>
        )}

        <ul className="flex flex-col divide-y divide-borde">
          {amonestaciones.map((amonestacion) => (
            <li key={amonestacion.id} className="flex items-start gap-3 py-2.5">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  {esEntrenador && (
                    <span className="font-medium text-tinta">{amonestacion.alumno_nombre}</span>
                  )}
                  <Chip
                    size="sm"
                    variant="soft"
                    color={amonestacion.gravedad === 'grave' ? 'danger' : 'default'}
                  >
                    {amonestacion.gravedad === 'grave' ? 'Grave' : 'Leve'}
                  </Chip>
                </div>
                <p className="text-sm text-tinta">{amonestacion.motivo}</p>
                <p className="text-xs text-tenue">
                  {new Date(amonestacion.fecha).toLocaleDateString('es-ES')}
                  {amonestacion.autor_nombre && ` · ${amonestacion.autor_nombre}`}
                </p>
              </div>
              {esEntrenador && (
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-tenue"
                  onPress={() => setAQuitar(amonestacion)}
                >
                  Quitar
                </Button>
              )}
            </li>
          ))}
        </ul>
      </Card.Content>

      <AlertDialog.Backdrop isOpen={aQuitar !== null} onOpenChange={() => setAQuitar(null)}>
        <AlertDialog.Container>
          <AlertDialog.Dialog className="sm:max-w-sm">
            <AlertDialog.Header>
              <AlertDialog.Heading>¿Quitar la amonestación?</AlertDialog.Heading>
            </AlertDialog.Header>
            <AlertDialog.Body>
              <p className="text-tenue">
                {aQuitar?.alumno_nombre}: {aQuitar?.motivo}
              </p>
            </AlertDialog.Body>
            <AlertDialog.Footer>
              <Button slot="close" variant="tertiary">
                Cancelar
              </Button>
              <Button variant="danger" onPress={borrar}>
                Quitar
              </Button>
            </AlertDialog.Footer>
          </AlertDialog.Dialog>
        </AlertDialog.Container>
      </AlertDialog.Backdrop>
    </Card>
  )
}

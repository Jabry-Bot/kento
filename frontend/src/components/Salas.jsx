import { useEffect, useState } from 'react'
import { AlertDialog, Button, Card } from '@heroui/react'
import { acceder, primerError } from '../api/cliente'
import { useForm } from '../hooks/useForm'
import { DialogoTexto } from './DialogoTexto'

export const Salas = ({ gimnasioId }) => {
  const [salas, setSalas] = useState([])
  const [error, setError] = useState(null)
  const [renombrando, setRenombrando] = useState(null)
  const [aBorrar, setABorrar] = useState(null)
  const { nombre, formState, onInputChange, onResetForm } = useForm({ nombre: '' })
  const ruta = `/api/gimnasios/${gimnasioId}/salas/`

  useEffect(() => {
    const cargarSalas = async () => {
      const resp = await acceder(ruta)
      setSalas(await resp.json())
    }
    cargarSalas()
  }, [ruta])

  const crear = async (e) => {
    e.preventDefault()

    const resp = await acceder(ruta, { method: 'POST', body: JSON.stringify(formState) })
    const datos = await resp.json()

    if (!resp.ok) {
      setError(primerError(datos))
      return
    }
    setSalas([...salas, datos])
    setError(null)
    onResetForm()
  }

  const renombrar = async (nuevo) => {
    const sala = renombrando
    setRenombrando(null)
    if (nuevo === sala.nombre) return

    const resp = await acceder(`${ruta}${sala.id}/`, {
      method: 'PATCH',
      body: JSON.stringify({ nombre: nuevo }),
    })
    const datos = await resp.json()

    if (!resp.ok) {
      setError(primerError(datos))
      return
    }
    setSalas(salas.map((s) => (s.id === sala.id ? datos : s)))
    setError(null)
  }

  const borrar = async () => {
    const sala = aBorrar
    setABorrar(null)
    const resp = await acceder(`${ruta}${sala.id}/`, { method: 'DELETE' })

    if (resp.ok) setSalas(salas.filter((s) => s.id !== sala.id))
  }

  return (
    <Card className="w-full">
      <Card.Header>
        <Card.Title className="text-xl font-bold">Salas ({salas.length})</Card.Title>
        <Card.Description>Donde se dan las clases y los combates</Card.Description>
      </Card.Header>

      <Card.Content className="gap-4">
        <ul className="flex flex-col divide-y divide-borde">
          {salas.map((sala) => (
            <li key={sala.id} className="flex items-center gap-2 py-2.5">
              <span className="flex-1 font-semibold text-tinta">{sala.nombre}</span>
              <Button size="sm" variant="ghost" onPress={() => setRenombrando(sala)}>
                Renombrar
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="text-primario"
                onPress={() => setABorrar(sala)}
              >
                Borrar
              </Button>
            </li>
          ))}
        </ul>

        <form onSubmit={crear} className="flex gap-2">
          <input
            name="nombre"
            value={nombre}
            onChange={onInputChange}
            placeholder="Tatami grande"
            required
            className="campo flex-1"
          />
          <Button type="submit" variant="secondary">
            Añadir
          </Button>
        </form>
        {error && <p className="text-sm text-primario">{error}</p>}
      </Card.Content>

      {renombrando && (
        <DialogoTexto
          titulo="Renombrar sala"
          etiqueta="Nombre"
          boton="Guardar"
          inicial={renombrando.nombre}
          lineas={1}
          obligatorio
          alCerrar={() => setRenombrando(null)}
          alAceptar={renombrar}
        />
      )}

      <AlertDialog.Backdrop isOpen={aBorrar !== null} onOpenChange={() => setABorrar(null)}>
        <AlertDialog.Container>
          <AlertDialog.Dialog className="sm:max-w-sm">
            <AlertDialog.Header>
              <AlertDialog.Heading>¿Borrar la sala {aBorrar?.nombre}?</AlertDialog.Heading>
            </AlertDialog.Header>
            <AlertDialog.Body>
              <p className="text-tenue">Las clases que tenía se quedarán sin sala.</p>
            </AlertDialog.Body>
            <AlertDialog.Footer>
              <Button slot="close" variant="tertiary">
                Cancelar
              </Button>
              <Button variant="danger" onPress={borrar}>
                Borrar
              </Button>
            </AlertDialog.Footer>
          </AlertDialog.Dialog>
        </AlertDialog.Container>
      </AlertDialog.Backdrop>
    </Card>
  )
}

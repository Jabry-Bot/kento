import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { AlertDialog, Button } from '@heroui/react'
import { acceder } from '../api/cliente'
import { AQuienAtender } from '../components/AQuienAtender'
import { Amonestaciones } from '../components/Amonestaciones'
import { InicioAlumno } from '../components/InicioAlumno'
import { Panel } from '../components/Panel'

export const Gimnasio = () => {
  const { gimnasioId } = useParams()
  const navigate = useNavigate()
  const [gimnasio, setGimnasio] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    const cargarGimnasio = async () => {
      const resp = await acceder(`/api/gimnasios/${gimnasioId}/`)
      setGimnasio(resp.ok ? await resp.json() : false)
    }
    cargarGimnasio()
  }, [gimnasioId])

  if (gimnasio === null) return <p className="text-tenue">Cargando...</p>
  if (gimnasio === false) return <p className="text-tenue">No puedes entrar en este gimnasio</p>

  const esEntrenador = gimnasio.rol !== 'alumno'

  const salir = async () => {
    const resp = await acceder(`/api/gimnasios/${gimnasioId}/salir/`, { method: 'POST' })

    if (!resp.ok) {
      const datos = await resp.json()
      setError(datos.error)
      return
    }
    navigate('/')
  }

  return (
    <>
      <div>
        <p className="capitalize text-tenue">{gimnasio.rol}</p>
        <h1 className="titulo text-4xl">{gimnasio.nombre}</h1>
      </div>

      {esEntrenador && <Panel gimnasioId={gimnasioId} />}
      {esEntrenador && <AQuienAtender gimnasioId={gimnasioId} />}
      {!esEntrenador && <InicioAlumno gimnasioId={gimnasioId} />}
      {!esEntrenador && <Amonestaciones gimnasioId={gimnasioId} rol={gimnasio.rol} />}

      <AlertDialog>
        <Button variant="danger-soft" size="sm">
          Salir del gimnasio
        </Button>
        <AlertDialog.Backdrop>
          <AlertDialog.Container>
            <AlertDialog.Dialog className="sm:max-w-sm">
              <AlertDialog.Header>
                <AlertDialog.Heading>¿Salir de {gimnasio.nombre}?</AlertDialog.Heading>
              </AlertDialog.Header>
              <AlertDialog.Body>
                <p>Dejarás de ver sus clases, avisos y torneos.</p>
              </AlertDialog.Body>
              <AlertDialog.Footer>
                <Button slot="close" variant="tertiary">
                  Cancelar
                </Button>
                <Button slot="close" variant="danger" onPress={salir}>
                  Salir
                </Button>
              </AlertDialog.Footer>
            </AlertDialog.Dialog>
          </AlertDialog.Container>
        </AlertDialog.Backdrop>
      </AlertDialog>
      {error && <p className="text-primario">{error}</p>}
    </>
  )
}

import { useState } from 'react'
import { AlertDialog, Button } from '@heroui/react'

export const DialogoTexto = ({
  titulo,
  etiqueta,
  boton,
  inicial = '',
  lineas = 3,
  obligatorio = false,
  alCerrar,
  alAceptar,
}) => {
  const [texto, setTexto] = useState(inicial)
  const vacio = texto.trim() === ''

  return (
    <AlertDialog.Backdrop isOpen onOpenChange={alCerrar}>
      <AlertDialog.Container>
        <AlertDialog.Dialog className="sm:max-w-md">
          <AlertDialog.Header>
            <AlertDialog.Heading>{titulo}</AlertDialog.Heading>
          </AlertDialog.Header>
          <AlertDialog.Body>
            <label className="etiqueta">
              {etiqueta}
              <textarea
                value={texto}
                onChange={(e) => setTexto(e.target.value)}
                rows={lineas}
                className="campo resize-none"
              />
            </label>
          </AlertDialog.Body>
          <AlertDialog.Footer>
            <Button slot="close" variant="tertiary">
              Cancelar
            </Button>
            <Button isDisabled={obligatorio && vacio} onPress={() => alAceptar(texto.trim())}>
              {boton}
            </Button>
          </AlertDialog.Footer>
        </AlertDialog.Dialog>
      </AlertDialog.Container>
    </AlertDialog.Backdrop>
  )
}

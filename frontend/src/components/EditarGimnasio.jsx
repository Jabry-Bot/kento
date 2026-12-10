import { useState } from 'react'
import { Avatar, Button, Card } from '@heroui/react'
import { acceder, primerError } from '../api/cliente'
import { useForm } from '../hooks/useForm'

export const EditarGimnasio = ({ gimnasio, alGuardar }) => {
  const { nombre, ciudad, onInputChange } = useForm({
    nombre: gimnasio.nombre,
    ciudad: gimnasio.ciudad,
  })
  const [logo, setLogo] = useState(null)
  const [mensaje, setMensaje] = useState(null)

  const guardar = async (e) => {
    e.preventDefault()

    const datosForm = new FormData()
    datosForm.append('nombre', nombre)
    datosForm.append('ciudad', ciudad)
    if (logo) datosForm.append('logo', logo)

    const resp = await acceder(`/api/gimnasios/${gimnasio.id}/gestion/`, {
      method: 'PATCH',
      body: datosForm,
    })
    const datos = await resp.json()

    if (!resp.ok) {
      setMensaje(primerError(datos))
      return
    }
    alGuardar({ ...datos, rol: gimnasio.rol })
    setMensaje('Guardado')
  }

  return (
    <Card className="w-full">
      <Card.Header>
        <Card.Title className="text-xl font-bold">Datos del gimnasio</Card.Title>
      </Card.Header>

      <Card.Content>
        <form onSubmit={guardar} className="flex flex-col gap-4">
          <div className="flex items-center gap-4">
            <Avatar color="accent" size="lg">
              {gimnasio.logo && <Avatar.Image src={gimnasio.logo} alt="" />}
              <Avatar.Fallback>{gimnasio.nombre[0]}</Avatar.Fallback>
            </Avatar>
            <label className="etiqueta">
              Logo
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setLogo(e.target.files[0])}
                className="text-sm text-tenue file:mr-3 file:rounded-full file:border-0 file:bg-elevada file:px-3 file:py-1.5 file:text-tinta"
              />
            </label>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="etiqueta">
              Nombre
              <input
                name="nombre"
                value={nombre}
                onChange={onInputChange}
                required
                className="campo"
              />
            </label>
            <label className="etiqueta">
              Ciudad
              <input name="ciudad" value={ciudad} onChange={onInputChange} className="campo" />
            </label>
          </div>

          <div className="flex items-center gap-3">
            <Button type="submit">Guardar</Button>
            {mensaje && <p className="text-sm text-tenue">{mensaje}</p>}
          </div>
        </form>
      </Card.Content>
    </Card>
  )
}

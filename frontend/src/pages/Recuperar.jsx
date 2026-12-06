import { useState } from 'react'
import { Link } from 'react-router'
import { Button } from '@heroui/react'
import { acceder, primerError } from '../api/cliente'
import { PantallaAcceso } from '../components/PantallaAcceso'
import { useForm } from '../hooks/useForm'

export const Recuperar = () => {
  const { email, formState, onInputChange } = useForm({ email: '' })
  const [mensaje, setMensaje] = useState(null)

  const pedirEnlace = async (e) => {
    e.preventDefault()

    const resp = await acceder(
      '/api/cuentas/recuperar/',
      { method: 'POST', body: JSON.stringify(formState) },
      false,
    )
    const datos = await resp.json()
    setMensaje(resp.ok ? datos.mensaje : primerError(datos))
  }

  return (
    <PantallaAcceso titulo="Recuperar contraseña">
      <p className="text-sm text-tenue">Te enviaremos un enlace para elegir una nueva.</p>
      <form onSubmit={pedirEnlace} className="flex flex-col gap-3">
        <label className="etiqueta">
          Email
          <input
            type="email"
            name="email"
            value={email}
            onChange={onInputChange}
            placeholder="tu@correo.com"
            required
            className="campo"
          />
        </label>
        <Button type="submit" fullWidth>
          Enviarme un enlace
        </Button>
      </form>

      {mensaje && <p className="text-sm text-tinta">{mensaje}</p>}

      <Link to="/login" className="text-center text-sm text-tenue hover:text-tinta">
        Volver a iniciar sesión
      </Link>
    </PantallaAcceso>
  )
}

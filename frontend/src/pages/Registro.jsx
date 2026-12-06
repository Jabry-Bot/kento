import { useState } from 'react'
import { Link } from 'react-router'
import { Button } from '@heroui/react'
import { acceder, primerError } from '../api/cliente'
import { PantallaAcceso } from '../components/PantallaAcceso'
import { useForm } from '../hooks/useForm'

export const Registro = () => {
  const { first_name, last_name, email, password, formState, onInputChange } = useForm({
    first_name: '',
    last_name: '',
    email: '',
    password: '',
  })
  const [error, setError] = useState(null)
  const [enviado, setEnviado] = useState(false)

  const registrarse = async (e) => {
    e.preventDefault()

    const resp = await acceder(
      '/api/cuentas/registro/',
      { method: 'POST', body: JSON.stringify(formState) },
      false,
    )
    const datos = await resp.json()

    if (!resp.ok) {
      setError(primerError(datos))
      return
    }
    setEnviado(true)
  }

  if (enviado) {
    return (
      <PantallaAcceso titulo="Revisa tu correo">
        <p className="text-tinta">
          Te hemos enviado un enlace a <b>{email}</b> para activar tu cuenta.
        </p>
      </PantallaAcceso>
    )
  }

  return (
    <PantallaAcceso titulo="Crear cuenta">
      <form onSubmit={registrarse} className="flex flex-col gap-3">
        <div className="grid grid-cols-2 gap-3">
          <label className="etiqueta">
            Nombre
            <input
              name="first_name"
              value={first_name}
              onChange={onInputChange}
              required
              className="campo"
            />
          </label>
          <label className="etiqueta">
            Apellidos
            <input name="last_name" value={last_name} onChange={onInputChange} className="campo" />
          </label>
        </div>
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
        <label className="etiqueta">
          Contraseña
          <input
            type="password"
            name="password"
            value={password}
            onChange={onInputChange}
            placeholder="Mínimo 8 caracteres"
            minLength={8}
            required
            className="campo"
          />
        </label>
        <Button type="submit" fullWidth>
          Crear cuenta
        </Button>
      </form>
      {error && <p className="text-sm text-primario">{error}</p>}
      <Link to="/login" className="text-center text-sm text-tenue hover:text-tinta">
        Ya tengo cuenta
      </Link>
    </PantallaAcceso>
  )
}

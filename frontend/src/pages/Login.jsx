import { GoogleLogin } from '@react-oauth/google'
import { useState } from 'react'
import { Link } from 'react-router'
import { Button } from '@heroui/react'
import { acceder, primerError } from '../api/cliente'
import { useSesion } from '../stores/useSesion'
import { PantallaAcceso } from '../components/PantallaAcceso'
import { useForm } from '../hooks/useForm'

export const Login = () => {
  const login = useSesion((sesion) => sesion.login)
  const { email, password, formState, onInputChange } = useForm({ email: '', password: '' })
  const [error, setError] = useState(null)

  const entrar = async (ruta, body) => {
    const resp = await acceder(
      ruta,
      {
        method: 'POST',
        body: JSON.stringify(body),
      },
      false,
    )
    const datos = await resp.json()

    if (!resp.ok) {
      setError(primerError(datos))
      return
    }

    login(datos)
  }

  const entrarEmail = (e) => {
    e.preventDefault()
    entrar('/api/cuentas/login/', formState)
  }

  return (
    <PantallaAcceso titulo="Iniciar sesión">
      <div className="flex justify-center scheme-light">
        <GoogleLogin
          onSuccess={({ credential }) => entrar('/api/cuentas/google/', { credential })}
          onError={() => setError('No se ha podido iniciar sesión con Google')}
          theme="filled_black"
          shape="pill"
          locale="es"
        />
      </div>

      <p className="text-center text-sm text-tenue">o con tu email</p>

      <form onSubmit={entrarEmail} className="flex flex-col gap-3">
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
            required
            className="campo"
          />
        </label>
        <Button type="submit" fullWidth>
          Entrar
        </Button>
      </form>

      {error && <p className="text-sm text-primario">{error}</p>}

      <div className="flex flex-col items-center gap-2 text-sm">
        <Link to="/recuperar" className="text-tenue hover:text-tinta">
          He olvidado mi contraseña
        </Link>
        <Link to="/registro" className="font-semibold text-tinta hover:text-primario">
          Crear una cuenta
        </Link>
      </div>
    </PantallaAcceso>
  )
}

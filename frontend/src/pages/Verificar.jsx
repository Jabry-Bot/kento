import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { Button } from '@heroui/react'
import { acceder, primerError } from '../api/cliente'
import { PantallaAcceso } from '../components/PantallaAcceso'
import { useSesion } from '../stores/useSesion'

export const Verificar = () => {
  const { usuarioId, token } = useParams()
  const login = useSesion((sesion) => sesion.login)
  const navigate = useNavigate()
  const [error, setError] = useState(null)

  const activar = async () => {
    const resp = await acceder(
      `/api/cuentas/verificar/${usuarioId}/${token}/`,
      { method: 'POST' },
      false,
    )
    const datos = await resp.json()
    if (!resp.ok) {
      setError(primerError(datos))
      return
    }
    login(datos)
    navigate('/')
  }
  return (
    <PantallaAcceso titulo="Activa tu cuenta">
      <p className="text-sm text-tenue">Un último paso y ya puedes entrar.</p>
      <Button fullWidth onPress={activar}>
        Activar mi cuenta
      </Button>
      {error && <p className="text-sm text-primario">{error}</p>}
      <Link to="/login" className="text-center text-sm text-tenue hover:text-tinta">
        Ir a iniciar sesión
      </Link>
    </PantallaAcceso>
  )
}

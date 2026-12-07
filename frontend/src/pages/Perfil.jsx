import { useEffect, useState } from 'react'
import { Avatar, Card } from '@heroui/react'
import { acceder, primerError } from '../api/cliente'
import { FormularioFicha } from '../components/FormularioFicha'
import { useSesion } from '../stores/useSesion'

export const Perfil = () => {
  const usuario = useSesion((sesion) => sesion.usuario)
  const [ficha, setFicha] = useState(null)
  const actualizarUsuario = useSesion((sesion) => sesion.actualizarUsuario)
  const [error, setError] = useState(null)

  useEffect(() => {
    const cargarFicha = async () => {
      const resp = await acceder('/api/cuentas/yo/ficha/')
      setFicha(await resp.json())
    }
    cargarFicha()
  }, [])

  const cambiarFoto = async (e) => {
    const datosForm = new FormData()
    datosForm.append('foto_perfil', e.target.files[0])

    const resp = await acceder('/api/cuentas/yo/foto/', { method: 'PATCH', body: datosForm })
    const datos = await resp.json()
    if (!resp.ok) {
      setError(primerError(datos))
      return
    }
    setError(null)
    actualizarUsuario(datos)
  }

  return (
    <>
      <h1 className="titulo text-4xl">Mi perfil</h1>

      <Card className="w-full max-w-md">
        <Card.Content className="flex-row items-center gap-4">
          <Avatar color="accent" className="size-20">
            {usuario?.foto && <Avatar.Image src={usuario.foto} alt="" />}
            <Avatar.Fallback className="text-3xl">{usuario?.first_name?.[0]}</Avatar.Fallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xl font-bold text-tinta">
              {usuario?.first_name} {usuario?.last_name}
            </p>
            <p className="truncate text-tenue">{usuario?.email}</p>
            <label className="mt-1 inline-block cursor-pointer text-sm font-semibold text-primario hover:underline">
              Cambiar foto
              <input type="file" accept="image/*" onChange={cambiarFoto} className="hidden" />
            </label>
          </div>
        </Card.Content>
      </Card>
      {error && <p className="text-sm text-primario">{error}</p>}

      {ficha === null ? (
        <p className="text-tenue">Cargando...</p>
      ) : (
        <FormularioFicha ficha={ficha} />
      )}
    </>
  )
}

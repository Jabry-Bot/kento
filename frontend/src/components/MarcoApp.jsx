import { useEffect, useState } from 'react'
import { Link, Outlet, useParams } from 'react-router'
import { Avatar } from '@heroui/react'
import { acceder } from '../api/cliente'
import { useSesion } from '../stores/useSesion'
import { seccionesDe } from '../utils/secciones'
import { BarraInferior } from './BarraInferior'
import { Campana } from './Campana'
import { PanelLateral } from './PanelLateral'

export const MarcoApp = () => {
  const { gimnasioId } = useParams()
  const usuario = useSesion((sesion) => sesion.usuario)
  const actualizarUsuario = useSesion((sesion) => sesion.actualizarUsuario)
  const [gimnasio, setGimnasio] = useState(null)

  useEffect(() => {
    const cargarUsuario = async () => {
      const resp = await acceder('/api/cuentas/yo/')
      if (resp.ok) actualizarUsuario(await resp.json())
    }
    cargarUsuario()
  }, [actualizarUsuario])

  useEffect(() => {
    if (!gimnasioId) return
    const cargarGimnasio = async () => {
      const resp = await acceder(`/api/gimnasios/${gimnasioId}/`)
      setGimnasio(resp.ok ? await resp.json() : null)
    }
    cargarGimnasio()
  }, [gimnasioId])

  const actual = gimnasio && String(gimnasio.id) === gimnasioId ? gimnasio : null
  const secciones = seccionesDe(actual)

  return (
    <div className="min-h-screen md:pl-64">
      <PanelLateral gimnasio={actual} secciones={secciones} />

      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-borde bg-fondo/80 px-4 py-3 backdrop-blur md:justify-end md:px-8">
        <Link to="/" className="text-xl font-extrabold tracking-tight text-tinta md:hidden">
          Kento<span className="text-primario">.</span>
        </Link>
        <div className="flex items-center gap-4">
          <Campana />
          <Link to="/perfil" className="flex items-center gap-2 font-medium text-tinta">
            <Avatar size="sm">
              <Avatar.Image src={usuario?.foto} alt="" />
              <Avatar.Fallback>{usuario?.first_name?.[0]}</Avatar.Fallback>
            </Avatar>
            <span className="hidden sm:inline">{usuario?.first_name}</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-col items-start gap-6 p-4 pb-24 md:p-10">
        <Outlet context={actual} />
      </main>

      <BarraInferior secciones={secciones} />
    </div>
  )
}

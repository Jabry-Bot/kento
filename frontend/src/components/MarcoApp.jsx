import { useEffect, useState } from 'react'
import { Link, Outlet, useParams } from 'react-router'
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
    <div className="min-h-screen bg-fondo md:pl-64">
      <PanelLateral gimnasio={actual} secciones={secciones} />

      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-borde bg-superficie px-4 py-3 md:justify-end md:px-8">
        <Link to="/" className="text-xl font-bold text-primario md:hidden">
          Kento
        </Link>
        <div className="flex items-center gap-4">
          <Campana />
          <Link to="/perfil" className="flex items-center gap-2 text-tinta">
            {usuario?.foto && (
              <img src={usuario.foto} alt="" className="h-8 w-8 rounded-full object-cover" />
            )}
            <span className="hidden sm:inline">{usuario?.first_name}</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-4xl flex-col items-start gap-6 p-4 pb-24 md:p-8">
        <Outlet context={actual} />
      </main>

      <BarraInferior secciones={secciones} />
    </div>
  )
}

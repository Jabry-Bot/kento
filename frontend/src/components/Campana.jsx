import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { Badge, Button, Popover } from '@heroui/react'
import { abrirSocket, acceder } from '../api/cliente'

export const Campana = () => {
  const navigate = useNavigate()
  const [abierta, setAbierta] = useState(false)
  const [noLeidas, setNoLeidas] = useState(0)
  const [lista, setLista] = useState([])
  useEffect(() => {
    let socket = null
    let cerrada = false

    const cargar = async () => {
      const resp = await acceder('/api/notificaciones/')
      if (!resp.ok) return
      const datos = await resp.json()
      setNoLeidas(datos.no_leidas)
      setLista(datos.lista)
    }

    const conectar = async () => {
      await cargar()
      if (cerrada) return

      socket = abrirSocket('/ws/notificaciones/')
      socket.onmessage = (evento) => {
        const notificacion = JSON.parse(evento.data)
        setLista((anterior) => [notificacion, ...anterior])
        setNoLeidas((anterior) => anterior + 1)
      }
      socket.onclose = () => {
        if (!cerrada) setTimeout(conectar, 5000)
      }
    }

    conectar()
    return () => {
      cerrada = true
      socket?.close()
    }
  }, [])

  const abrir = (notificacion) => {
    setAbierta(false)
    if (notificacion.enlace) navigate(notificacion.enlace)
  }

  const leerTodas = async () => {
    const resp = await acceder('/api/notificaciones/leidas/', { method: 'POST' })
    if (!resp.ok) return
    setNoLeidas(0)
    setLista(lista.map((n) => ({ ...n, leida: true })))
  }

  return (
    <Popover isOpen={abierta} onOpenChange={setAbierta}>
      <Badge.Anchor>
        <Button isIconOnly variant="ghost" aria-label="Notificaciones">
          <svg
            viewBox="0 0 24 24"
            className="h-5 w-5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
            <path d="M13.7 21a2 2 0 0 1-3.4 0" />
          </svg>
        </Button>
        {noLeidas > 0 && (
          <Badge color="danger" size="sm">
            {noLeidas}
          </Badge>
        )}
      </Badge.Anchor>

      <Popover.Content placement="bottom end" className="w-80 max-w-[90vw]">
        <Popover.Dialog className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <Popover.Heading className="font-bold text-tinta">Notificaciones</Popover.Heading>
            {noLeidas > 0 && (
              <button onClick={leerTodas} className="text-sm font-medium text-primario">
                Marcar como leídas
              </button>
            )}
          </div>

          {lista.length === 0 && <p className="text-sm text-tenue">No tienes notificaciones</p>}

          <ul className="flex max-h-96 flex-col gap-1 overflow-y-auto">
            {lista.map((notificacion) => (
              <li key={notificacion.id}>
                <button
                  onClick={() => abrir(notificacion)}
                  className="flex w-full gap-3 rounded-xl p-2 text-left hover:bg-elevada"
                >
                  <span
                    className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                      notificacion.leida ? 'bg-transparent' : 'bg-primario'
                    }`}
                  />
                  <span className="flex flex-col">
                    <span className="font-medium text-tinta">{notificacion.titulo}</span>
                    {notificacion.texto && (
                      <span className="text-sm text-tenue">{notificacion.texto}</span>
                    )}
                    <span className="text-xs text-tenue">
                      {new Date(notificacion.fecha).toLocaleString('es-ES')}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </Popover.Dialog>
      </Popover.Content>
    </Popover>
  )
}

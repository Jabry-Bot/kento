import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { Avatar, Button, Card, Chip } from '@heroui/react'
import { acceder } from '../api/cliente'
import { SinGimnasio } from '../components/SinGimnasio'

const ESTADOS = {
  pendiente: 'Pendiente de activar',
  suspendido: 'Suspendido',
}

export const Inicio = () => {
  const [membresias, setMembresias] = useState(null)
  const [creando, setCreando] = useState(false)

  useEffect(() => {
    const cargarGimnasios = async () => {
      const resp = await acceder('/api/gimnasios/')
      setMembresias(await resp.json())
    }
    cargarGimnasios()
  }, [])

  const alCrear = (gimnasio) => {
    setMembresias([...membresias, { id: gimnasio.id, rol: 'propietario', gimnasio }])
    setCreando(false)
  }

  if (membresias === null) return <p className="text-tenue">Cargando...</p>

  return (
    <>
      <h1 className="titulo text-4xl">Mis gimnasios</h1>

      <ul className="grid w-full gap-4 sm:grid-cols-2">
        {membresias.map(({ id, rol, gimnasio }) => (
          <li key={id}>
            <Card className="h-full">
              <Card.Content className="flex-row items-center gap-3">
                <Avatar color="accent">
                  {gimnasio.logo && <Avatar.Image src={gimnasio.logo} alt="" />}
                  <Avatar.Fallback>{gimnasio.nombre[0]}</Avatar.Fallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  {gimnasio.estado === 'activo' ? (
                    <Link
                      to={`/gimnasios/${gimnasio.id}`}
                      className="block truncate font-semibold text-tinta hover:text-primario"
                    >
                      {gimnasio.nombre}
                    </Link>
                  ) : (
                    <p className="truncate font-semibold text-tinta">{gimnasio.nombre}</p>
                  )}
                  <p className="text-sm text-tenue capitalize">{rol}</p>
                </div>
                {gimnasio.estado !== 'activo' && (
                  <Chip size="sm" variant="soft" color="warning">
                    {ESTADOS[gimnasio.estado]}
                  </Chip>
                )}
              </Card.Content>
            </Card>
          </li>
        ))}
      </ul>

      {membresias.length === 0 && (
        <p className="text-tenue">¿Eres alumno? Pide a tu entrenador que te invite por correo.</p>
      )}

      {creando || membresias.length === 0 ? (
        <SinGimnasio alCrear={alCrear} />
      ) : (
        <Button variant="secondary" onPress={() => setCreando(true)}>
          Crear otro gimnasio
        </Button>
      )}
    </>
  )
}

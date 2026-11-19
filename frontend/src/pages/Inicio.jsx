import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { acceder } from '../api/cliente'
import { SinGimnasio } from '../components/SinGimnasio'

export const Inicio = () => {
  const [membresias, setMembresias] = useState(null)

  useEffect(() => {
    const cargarGimnasios = async () => {
      const resp = await acceder('/api/gimnasios/')
      setMembresias(await resp.json())
    }
    cargarGimnasios()
  }, [])

  const alCrear = (gimnasio) => {
    setMembresias([{ id: gimnasio.id, rol: 'propietario', gimnasio }])
  }

  if (membresias === null) return <p className="text-tenue">Cargando...</p>

  return (
    <>
      {membresias.length === 0 ? (
        <SinGimnasio alCrear={alCrear} />
      ) : (
        <ul className="flex w-full max-w-sm flex-col gap-2">
          {membresias.map((membresia) => (
            <li key={membresia.id}>
              {membresia.gimnasio.estado === 'activo' ? (
                <Link
                  to={`/gimnasios/${membresia.gimnasio.id}`}
                  className="block rounded border border-borde bg-superficie p-3"
                >
                  <p className="font-bold text-tinta">{membresia.gimnasio.nombre}</p>
                  <p className="text-tenue">{membresia.rol}</p>
                </Link>
              ) : (
                <div className="rounded border border-borde bg-superficie p-3">
                  <p className="font-bold text-tinta">{membresia.gimnasio.nombre}</p>
                  <p className="text-tenue">
                    {membresia.gimnasio.estado === 'pendiente'
                      ? 'Pendiente de activar'
                      : 'Suspendido'}
                  </p>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

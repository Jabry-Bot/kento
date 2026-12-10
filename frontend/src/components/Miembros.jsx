import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { AlertDialog, Avatar, Button, Card } from '@heroui/react'
import { acceder } from '../api/cliente'
import { useSesion } from '../stores/useSesion'

const SEXOS = { H: 'Hombre', M: 'Mujer' }

const resumenFicha = (ficha) => {
  const partes = []
  if (ficha.edad) partes.push(`${ficha.edad} años`)
  if (ficha.sexo) partes.push(SEXOS[ficha.sexo])
  if (ficha.peso) partes.push(`${ficha.peso} kg`)
  return partes.length === 0 ? 'Ficha sin rellenar' : partes.join(' · ')
}

export const Miembros = ({ gimnasioId, equipo = false }) => {
  const [miembros, setMiembros] = useState([])
  const [busqueda, setBusqueda] = useState('')
  const [aDarBaja, setADarBaja] = useState(null)
  const yo = useSesion((estado) => estado.usuario)
  const ruta = `/api/gimnasios/${gimnasioId}/miembros/`
  const rutaLista = equipo ? `/api/gimnasios/${gimnasioId}/equipo/` : ruta

  useEffect(() => {
    const cargarMiembros = async () => {
      const resp = await acceder(rutaLista)
      setMiembros(await resp.json())
    }
    cargarMiembros()
  }, [rutaLista])

  const darBaja = async () => {
    const resp = await acceder(`${ruta}${aDarBaja.id}/`, { method: 'DELETE' })

    if (resp.ok) setMiembros(miembros.filter((m) => m.id !== aDarBaja.id))
    setADarBaja(null)
  }

  const visibles = miembros.filter((m) =>
    `${m.usuario.first_name} ${m.usuario.last_name}`.toLowerCase().includes(busqueda.toLowerCase()),
  )

  return (
    <Card className="w-full">
      <Card.Header className="flex-row flex-wrap items-center justify-between gap-2">
        <Card.Title className="text-lg">
          {equipo ? 'Equipo' : 'Alumnos'}{' '}
          <span className="font-normal text-tenue">({miembros.length})</span>
        </Card.Title>
        {!equipo && (
          <input
            type="search"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar por nombre"
            className="campo sm:w-56"
          />
        )}
      </Card.Header>

      <Card.Content>
        {visibles.length === 0 && (
          <p className="text-sm text-tenue">
            {busqueda ? 'Nadie coincide con la búsqueda.' : 'Todavía no hay nadie.'}
          </p>
        )}
        <ul className="flex flex-col divide-y divide-borde">
          {visibles.map((miembro) => (
            <li key={miembro.id} className="flex items-center gap-3 py-3">
              <Avatar color="accent">
                {miembro.usuario.foto && <Avatar.Image src={miembro.usuario.foto} alt="" />}
                <Avatar.Fallback>{miembro.usuario.first_name[0]}</Avatar.Fallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                {equipo ? (
                  <p className="truncate font-semibold text-tinta">
                    {miembro.usuario.first_name} {miembro.usuario.last_name}
                  </p>
                ) : (
                  <Link
                    to={`/gimnasios/${gimnasioId}/alumnos/${miembro.usuario.id}`}
                    className="block truncate font-semibold text-tinta hover:text-primario"
                  >
                    {miembro.usuario.first_name} {miembro.usuario.last_name}
                  </Link>
                )}
                <p className="truncate text-sm text-tenue first-letter:uppercase">
                  {equipo ? miembro.rol : resumenFicha(miembro.ficha)}
                </p>
              </div>
              {(equipo || miembro.rol === 'alumno') && miembro.usuario.id !== yo.id && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-tenue"
                  onPress={() => setADarBaja(miembro)}
                >
                  Dar de baja
                </Button>
              )}
            </li>
          ))}
        </ul>
      </Card.Content>

      <AlertDialog.Backdrop isOpen={aDarBaja !== null} onOpenChange={() => setADarBaja(null)}>
        <AlertDialog.Container>
          <AlertDialog.Dialog className="sm:max-w-sm">
            <AlertDialog.Header>
              <AlertDialog.Heading>
                ¿Dar de baja a {aDarBaja?.usuario.first_name}?
              </AlertDialog.Heading>
            </AlertDialog.Header>
            <AlertDialog.Body>
              <p>Dejará de ver las clases, avisos y torneos del gimnasio.</p>
            </AlertDialog.Body>
            <AlertDialog.Footer>
              <Button slot="close" variant="tertiary">
                Cancelar
              </Button>
              <Button variant="danger" onPress={darBaja}>
                Dar de baja
              </Button>
            </AlertDialog.Footer>
          </AlertDialog.Dialog>
        </AlertDialog.Container>
      </AlertDialog.Backdrop>
    </Card>
  )
}

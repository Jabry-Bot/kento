import { useEffect, useState } from 'react'
import { useParams } from 'react-router'
import { Button, Card } from '@heroui/react'
import { acceder, primerError } from '../api/cliente'
import { Combate, EditarCombate } from '../components/Cuadro'
import { NuevoCombate } from '../components/NuevoCombate'
import { useSesion } from '../stores/useSesion'

export const Combates = () => {
  const { gimnasioId } = useParams()
  const ruta = `/api/gimnasios/${gimnasioId}/torneos/combates/`
  const usuario = useSesion((estado) => estado.usuario)
  const [rol, setRol] = useState(null)
  const [salas, setSalas] = useState([])
  const [alumnos, setAlumnos] = useState([])
  const [combates, setCombates] = useState(null)
  const [elegido, setElegido] = useState(null)
  const [cambios, setCambios] = useState(0)

  useEffect(() => {
    const cargarGimnasio = async () => {
      const resp = await acceder(`/api/gimnasios/${gimnasioId}/`)
      const gimnasio = await resp.json()
      setRol(gimnasio.rol)
      if (gimnasio.rol === 'alumno') return

      const respSalas = await acceder(`/api/gimnasios/${gimnasioId}/salas/`)
      setSalas(await respSalas.json())
      const respAlumnos = await acceder(`/api/gimnasios/${gimnasioId}/miembros/`)
      setAlumnos(await respAlumnos.json())
    }
    cargarGimnasio()
  }, [gimnasioId])

  useEffect(() => {
    const cargar = async () => {
      const resp = await acceder(ruta)
      setCombates(await resp.json())
    }
    cargar()
  }, [ruta, cambios])

  if (combates === null) return <p className="text-tenue">Cargando...</p>

  const esEntrenador = rol && rol !== 'alumno'
  const seleccionado = combates.find((combate) => combate.id === elegido)
  const disputados = combates.filter((combate) => combate.ganador)
  const victorias = disputados.filter((combate) => combate.ganador === usuario.id).length

  const enviar = async (url, method, cuerpo) => {
    const resp = await acceder(url, { method, body: JSON.stringify(cuerpo) })
    if (!resp.ok) return primerError(await resp.json())
    setCambios((anteriores) => anteriores + 1)
    return null
  }

  const crear = (datos) => enviar(ruta, 'POST', datos)

  const apuntar = (combate, ganador, metodo, marcador) =>
    enviar(`${ruta}${combate.id}/`, 'PUT', { ganador, metodo, marcador })

  const programar = (combate, fecha, sala) =>
    enviar(`${ruta}${combate.id}/`, 'PATCH', { fecha, sala: sala || null })

  const borrar = async (combate) => {
    await enviar(`${ruta}${combate.id}/`, 'DELETE')
    setElegido(null)
  }

  const elegir = (combate) => {
    if (!esEntrenador || combate.ganador) return null
    return () => setElegido(combate.id === elegido ? null : combate.id)
  }

  return (
    <>
      <h1 className="titulo text-4xl">Combates</h1>

      {!esEntrenador && (
        <section className="grid w-full grid-cols-2 gap-4">
          <Card>
            <Card.Content>
              <p className="text-sm text-tenue">Victorias</p>
              <p className="text-4xl font-extrabold text-green-400">{victorias}</p>
            </Card.Content>
          </Card>
          <Card>
            <Card.Content>
              <p className="text-sm text-tenue">Derrotas</p>
              <p className="text-4xl font-extrabold text-tinta">{disputados.length - victorias}</p>
            </Card.Content>
          </Card>
        </section>
      )}

      {esEntrenador && <NuevoCombate alumnos={alumnos} salas={salas} crear={crear} />}

      {seleccionado && (
        <section className="tarjeta flex w-full flex-col gap-3">
          <EditarCombate
            key={seleccionado.id}
            combate={seleccionado}
            salas={salas}
            apuntar={apuntar}
            programar={programar}
            alCerrar={() => setElegido(null)}
          />
          <Button variant="danger-soft" className="self-start" onPress={() => borrar(seleccionado)}>
            Borrar combate
          </Button>
        </section>
      )}

      <section className="tarjeta flex w-full flex-col gap-4">
        <h2 className="subtitulo">{esEntrenador ? 'Combates del gimnasio' : 'Tus combates'}</h2>
        {combates.length === 0 && <p className="text-tenue">Todavía no hay combates.</p>}
        <div className="grid gap-3 sm:grid-cols-2">
          {combates.map((combate) => (
            <Combate
              key={combate.id}
              combate={combate}
              elegido={combate.id === elegido}
              alElegir={elegir(combate)}
            />
          ))}
        </div>
        {esEntrenador && combates.length > 0 && (
          <p className="text-sm text-tenue">
            Pulsa un combate pendiente para programarlo o apuntar el resultado
          </p>
        )}
      </section>
    </>
  )
}

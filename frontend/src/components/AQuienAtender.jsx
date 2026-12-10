import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { Avatar, Button, Card, Chip, Tabs } from '@heroui/react'
import { acceder } from '../api/cliente'
import { DialogoTexto } from './DialogoTexto'
import { dia } from '../utils/fecha'

const NIVELES = { alto: 'Alto', medio: 'Medio' }

export const AQuienAtender = ({ gimnasioId }) => {
  const ruta = `/api/gimnasios/${gimnasioId}/riesgo/`
  const [datos, setDatos] = useState(null)
  const [pestana, setPestana] = useState('riesgo')
  const [cambios, setCambios] = useState(0)
  const [mensaje, setMensaje] = useState(null)
  const [atendiendo, setAtendiendo] = useState(null)
  const [avisando, setAvisando] = useState(null)

  useEffect(() => {
    const cargar = async () => {
      const resp = await acceder(ruta)
      if (resp.ok) setDatos(await resp.json())
    }
    cargar()
  }, [ruta, cambios])

  if (!datos) return <p className="text-tenue">Calculando el riesgo de abandono...</p>

  const atender = async (nota) => {
    const fila = atendiendo
    setAtendiendo(null)
    await acceder(`${ruta}${fila.usuario.id}/atendido/`, {
      method: 'POST',
      body: JSON.stringify({ nota }),
    })
    setMensaje(`${fila.usuario.first_name} marcado como atendido durante 14 días`)
    setCambios((anteriores) => anteriores + 1)
  }

  const avisar = async (texto) => {
    const usuario = avisando
    setAvisando(null)
    const resp = await acceder(`/api/gimnasios/${gimnasioId}/avisos/`, {
      method: 'POST',
      body: JSON.stringify({
        titulo: 'Mensaje de tu entrenador',
        texto,
        alumno: usuario.id,
      }),
    })
    if (resp.ok) setMensaje(`Aviso enviado a ${usuario.first_name}`)
  }

  const foto = (usuario) => (
    <Avatar>
      <Avatar.Image src={usuario.foto} alt="" />
      <Avatar.Fallback>{usuario.first_name[0]}</Avatar.Fallback>
    </Avatar>
  )

  return (
    <Card className="w-full">
      <Card.Header className="flex-row flex-wrap items-end justify-between gap-2">
        <Card.Title className="text-xl font-bold">A quién atender hoy</Card.Title>
        <Card.Description>
          {datos.alto} en riesgo alto · {datos.medio} en riesgo medio
        </Card.Description>
      </Card.Header>

      <Card.Content>
        {mensaje && <p className="text-sm text-green-400">{mensaje}</p>}

        <Tabs selectedKey={pestana} onSelectionChange={setPestana}>
          <Tabs.ListContainer>
            <Tabs.List aria-label="Alumnos a atender">
              <Tabs.Tab id="riesgo">
                En riesgo ({datos.en_riesgo.length})
                <Tabs.Indicator />
              </Tabs.Tab>
              <Tabs.Tab id="motivados">
                Motivados ({datos.motivados.length})
                <Tabs.Indicator />
              </Tabs.Tab>
            </Tabs.List>
          </Tabs.ListContainer>

          <Tabs.Panel id="riesgo" className="flex flex-col divide-y divide-borde">
            {datos.en_riesgo.length === 0 && (
              <p className="py-4 text-tenue">Nadie en riesgo ahora mismo.</p>
            )}
            {datos.en_riesgo.map((fila) => (
              <article key={fila.usuario.id} className="flex gap-3 py-4">
                {foto(fila.usuario)}
                <div className="flex min-w-0 flex-1 flex-col gap-3 sm:flex-row sm:items-center">
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        to={`/gimnasios/${gimnasioId}/alumnos/${fila.usuario.id}`}
                        className="font-semibold text-tinta hover:text-primario"
                      >
                        {fila.usuario.first_name} {fila.usuario.last_name}
                      </Link>
                      <Chip
                        size="sm"
                        variant="soft"
                        color={fila.nivel === 'alto' ? 'danger' : 'warning'}
                      >
                        {NIVELES[fila.nivel]} · {fila.puntuacion}
                      </Chip>
                      {fila.cinturon && (
                        <span className="flex items-center gap-1 text-sm text-tenue">
                          <span
                            className="h-3 w-3 rounded-full border border-borde"
                            style={{ backgroundColor: fila.cinturon.color || 'transparent' }}
                          />
                          {fila.cinturon.nombre}
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-tinta/80">
                      {Object.values(fila.motivos).join(' · ')}
                    </p>
                    <p className="text-xs text-tenue">
                      {fila.ultima_clase
                        ? `Última clase: ${dia(fila.ultima_clase)}`
                        : 'Aún no ha venido a ninguna clase'}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" variant="secondary" onPress={() => setAvisando(fila.usuario)}>
                      Enviar aviso
                    </Button>
                    <Button size="sm" variant="ghost" onPress={() => setAtendiendo(fila)}>
                      Atendido
                    </Button>
                  </div>
                </div>
              </article>
            ))}
          </Tabs.Panel>

          <Tabs.Panel id="motivados" className="flex flex-col divide-y divide-borde">
            {datos.motivados.length === 0 && (
              <p className="py-4 text-tenue">
                Nadie tiene un examen cerca ni está listo para el siguiente cinturón.
              </p>
            )}
            {datos.motivados.map((fila) => (
              <article key={fila.usuario.id} className="flex items-center gap-3 py-4">
                {foto(fila.usuario)}
                <div className="flex min-w-0 flex-1 flex-col">
                  <Link
                    to={`/gimnasios/${gimnasioId}/alumnos/${fila.usuario.id}`}
                    className="font-semibold text-tinta hover:text-primario"
                  >
                    {fila.usuario.first_name} {fila.usuario.last_name}
                  </Link>
                  <span className="text-sm text-tenue">
                    {fila.clases_semana} clases esta semana
                  </span>
                </div>
                <Chip variant="soft" color="success">
                  {fila.texto}
                </Chip>
              </article>
            ))}
          </Tabs.Panel>
        </Tabs>
      </Card.Content>

      {atendiendo && (
        <DialogoTexto
          titulo={`Atender a ${atendiendo.usuario.first_name}`}
          etiqueta="Nota (opcional)"
          boton="Marcar como atendido"
          alCerrar={() => setAtendiendo(null)}
          alAceptar={atender}
        />
      )}
      {avisando && (
        <DialogoTexto
          titulo={`Mensaje para ${avisando.first_name}`}
          etiqueta="Le llegará a la campana al momento"
          boton="Enviar"
          obligatorio
          alCerrar={() => setAvisando(null)}
          alAceptar={avisar}
        />
      )}
    </Card>
  )
}

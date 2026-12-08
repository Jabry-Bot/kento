import { useEffect, useState } from 'react'
import { Button, Card } from '@heroui/react'
import { acceder, primerError } from '../api/cliente'
import { useForm } from '../hooks/useForm'

export const EnviarAviso = ({ gimnasioId }) => {
  const [alumnos, setAlumnos] = useState([])
  const [mensaje, setMensaje] = useState(null)
  const [error, setError] = useState(null)
  const { alumno, titulo, texto, onInputChange, onResetForm } = useForm({
    alumno: '',
    titulo: '',
    texto: '',
  })

  useEffect(() => {
    const cargarAlumnos = async () => {
      const resp = await acceder(`/api/gimnasios/${gimnasioId}/miembros/`)
      const miembros = await resp.json()
      setAlumnos(miembros)
    }
    cargarAlumnos()
  }, [gimnasioId])

  const enviar = async (e) => {
    e.preventDefault()
    setError(null)
    setMensaje(null)

    const cuerpo = alumno ? { alumno, titulo, texto } : { titulo, texto }
    const resp = await acceder(`/api/gimnasios/${gimnasioId}/avisos/`, {
      method: 'POST',
      body: JSON.stringify(cuerpo),
    })
    const datos = await resp.json()

    if (!resp.ok) {
      setError(primerError(datos))
      return
    }
    setMensaje(`Aviso enviado a ${datos.enviados} alumnos`)
    onResetForm()
  }

  return (
    <Card className="w-full">
      <Card.Header>
        <Card.Title className="text-lg">Enviar aviso</Card.Title>
        <Card.Description>Les llega a la campana al momento.</Card.Description>
      </Card.Header>
      <Card.Content className="gap-3">
        <form onSubmit={enviar} className="flex flex-col gap-3">
          <label className="etiqueta">
            Para
            <select name="alumno" value={alumno} onChange={onInputChange} className="campo">
              <option value="">Todos los alumnos</option>
              {alumnos.map((m) => (
                <option key={m.id} value={m.usuario.id}>
                  {m.usuario.first_name} {m.usuario.last_name}
                </option>
              ))}
            </select>
          </label>
          <label className="etiqueta">
            Título
            <input
              name="titulo"
              value={titulo}
              onChange={onInputChange}
              maxLength={100}
              required
              className="campo"
            />
          </label>
          <label className="etiqueta">
            Mensaje
            <textarea
              name="texto"
              value={texto}
              onChange={onInputChange}
              placeholder="Opcional"
              maxLength={255}
              rows={4}
              className="campo resize-none"
            />
          </label>
          <Button type="submit" className="self-start">
            Enviar aviso
          </Button>
        </form>

        {mensaje && <p className="text-sm text-green-400">{mensaje}</p>}
        {error && <p className="text-sm text-primario">{error}</p>}
      </Card.Content>
    </Card>
  )
}

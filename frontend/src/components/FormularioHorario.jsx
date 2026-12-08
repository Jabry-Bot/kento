import { useEffect, useState } from 'react'
import { Button, Card } from '@heroui/react'
import { acceder, primerError } from '../api/cliente'
import { useForm } from '../hooks/useForm'

const DIAS = [
  ['L', 'Lunes'],
  ['M', 'Martes'],
  ['X', 'Miércoles'],
  ['J', 'Jueves'],
  ['V', 'Viernes'],
  ['S', 'Sábado'],
  ['D', 'Domingo'],
]

export const FormularioHorario = ({ gimnasioId, alCrear }) => {
  const [disciplinas, setDisciplinas] = useState([])
  const [salas, setSalas] = useState([])
  const [entrenadores, setEntrenadores] = useState([])
  const [dias, setDias] = useState([])
  const [error, setError] = useState(null)
  const { formState, onInputChange, onResetForm } = useForm({
    disciplina: '',
    sala: '',
    entrenador: '',
    hora_inicio: '',
    hora_fin: '',
    grupo: '',
    desde: '',
    hasta: '',
  })

  useEffect(() => {
    const cargar = async () => {
      const respDisciplinas = await acceder(`/api/gimnasios/${gimnasioId}/temario/disciplinas/`)
      setDisciplinas(await respDisciplinas.json())
      const respSalas = await acceder(`/api/gimnasios/${gimnasioId}/salas/`)
      setSalas(await respSalas.json())
      const respMiembros = await acceder(`/api/gimnasios/${gimnasioId}/miembros/?todos=1`)
      const miembros = await respMiembros.json()
      setEntrenadores(miembros.filter((miembro) => miembro.rol !== 'alumno'))
    }
    cargar()
  }, [gimnasioId])

  const marcarDia = (dia) => {
    setDias(dias.includes(dia) ? dias.filter((d) => d !== dia) : [...dias, dia])
  }

  const crear = async (e) => {
    e.preventDefault()
    if (dias.length === 0) {
      setError('Elige al menos un día')
      return
    }

    for (const dia of dias) {
      const resp = await acceder(`/api/gimnasios/${gimnasioId}/entrenamiento/horarios/`, {
        method: 'POST',
        body: JSON.stringify({
          ...formState,
          sala: formState.sala || null,
          entrenador: formState.entrenador || null,
          dia_semana: dia,
        }),
      })
      if (!resp.ok) {
        setError(primerError(await resp.json()))
        return
      }
    }
    setError(null)
    setDias([])
    onResetForm()
    alCrear()
  }

  return (
    <Card className="w-full">
      <Card.Header>
        <Card.Title className="text-lg">Nuevo horario</Card.Title>
        <Card.Description>Se crea una clase cada semana entre las dos fechas.</Card.Description>
      </Card.Header>
      <Card.Content>
        <form onSubmit={crear} className="grid w-full gap-4 sm:grid-cols-2">
          <label className="etiqueta">
            Disciplina
            <select
              name="disciplina"
              value={formState.disciplina}
              onChange={onInputChange}
              required
              className="campo"
            >
              <option value="">Elige una</option>
              {disciplinas.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.nombre}
                </option>
              ))}
            </select>
          </label>
          <label className="etiqueta">
            Sala
            <select name="sala" value={formState.sala} onChange={onInputChange} className="campo">
              <option value="">Sin sala</option>
              {salas.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nombre}
                </option>
              ))}
            </select>
          </label>
          <label className="etiqueta sm:col-span-2">
            Entrenador
            <select
              name="entrenador"
              value={formState.entrenador}
              onChange={onInputChange}
              className="campo"
            >
              <option value="">Sin asignar</option>
              {entrenadores.map((miembro) => (
                <option key={miembro.id} value={miembro.usuario.id}>
                  {miembro.usuario.first_name} {miembro.usuario.last_name}
                </option>
              ))}
            </select>
          </label>

          <fieldset className="flex flex-col sm:col-span-2">
            <legend className="mb-1 text-sm font-medium text-tenue">Días de la semana</legend>
            <div className="flex flex-wrap gap-2">
              {DIAS.map(([letra, nombre], dia) => (
                <button
                  key={dia}
                  type="button"
                  onClick={() => marcarDia(dia)}
                  aria-label={nombre}
                  aria-pressed={dias.includes(dia)}
                  className={`h-10 w-10 rounded-full font-semibold ${
                    dias.includes(dia)
                      ? 'bg-primario text-white'
                      : 'bg-elevada text-tinta hover:bg-borde'
                  }`}
                >
                  {letra}
                </button>
              ))}
            </div>
          </fieldset>

          <label className="etiqueta">
            Empieza a las
            <input
              type="time"
              name="hora_inicio"
              value={formState.hora_inicio}
              onChange={onInputChange}
              required
              className="campo"
            />
          </label>
          <label className="etiqueta">
            Termina a las
            <input
              type="time"
              name="hora_fin"
              value={formState.hora_fin}
              onChange={onInputChange}
              required
              className="campo"
            />
          </label>
          <label className="etiqueta">
            Desde el día
            <input
              type="date"
              name="desde"
              value={formState.desde}
              onChange={onInputChange}
              required
              className="campo"
            />
          </label>
          <label className="etiqueta">
            Hasta el día
            <input
              type="date"
              name="hasta"
              value={formState.hasta}
              onChange={onInputChange}
              required
              className="campo"
            />
          </label>
          <label className="etiqueta sm:col-span-2">
            Grupo
            <input
              name="grupo"
              value={formState.grupo}
              onChange={onInputChange}
              placeholder="Opcional, por ejemplo Infantil"
              className="campo"
            />
          </label>

          {error && <p className="text-sm text-primario sm:col-span-2">{error}</p>}
          <Button type="submit" className="sm:col-span-2 sm:justify-self-start">
            Crear horario
          </Button>
        </form>
      </Card.Content>
    </Card>
  )
}

import { useEffect, useState } from 'react'
import { acceder, primerError } from '../api/cliente'
import { useForm } from '../hooks/useForm'

const DIAS = ['L', 'M', 'X', 'J', 'V', 'S', 'D']

export const FormularioHorario = ({ gimnasioId, alCrear }) => {
  const [disciplinas, setDisciplinas] = useState([])
  const [salas, setSalas] = useState([])
  const [dias, setDias] = useState([])
  const [error, setError] = useState(null)
  const { formState, onInputChange, onResetForm } = useForm({
    disciplina: '',
    sala: '',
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
        body: JSON.stringify({ ...formState, sala: formState.sala || null, dia_semana: dia }),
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

  const campo = 'rounded border border-borde bg-superficie px-3 py-2'

  return (
    <form onSubmit={crear} className="flex w-full max-w-md flex-col gap-2">
      <h2 className="text-xl font-bold text-tinta">Nuevo horario</h2>
      <select
        name="disciplina"
        value={formState.disciplina}
        onChange={onInputChange}
        required
        className={campo}
      >
        <option value="">Disciplina</option>
        {disciplinas.map((d) => (
          <option key={d.id} value={d.id}>
            {d.nombre}
          </option>
        ))}
      </select>
      <select name="sala" value={formState.sala} onChange={onInputChange} className={campo}>
        <option value="">Sin sala</option>
        {salas.map((s) => (
          <option key={s.id} value={s.id}>
            {s.nombre}
          </option>
        ))}
      </select>

      <div className="flex gap-1">
        {DIAS.map((letra, dia) => (
          <button
            key={dia}
            type="button"
            onClick={() => marcarDia(dia)}
            className={`h-9 w-9 rounded border border-borde ${dias.includes(dia) ? 'bg-primario text-white' : 'bg-superficie text-tinta'}`}
          >
            {letra}
          </button>
        ))}
      </div>

      <label className="flex items-center gap-2 text-tenue">
        De
        <input
          type="time"
          name="hora_inicio"
          value={formState.hora_inicio}
          onChange={onInputChange}
          required
          className={campo}
        />
        a
        <input
          type="time"
          name="hora_fin"
          value={formState.hora_fin}
          onChange={onInputChange}
          required
          className={campo}
        />
      </label>
      <label className="flex items-center gap-2 text-tenue">
        Desde
        <input
          type="date"
          name="desde"
          value={formState.desde}
          onChange={onInputChange}
          required
          className={campo}
        />
      </label>
      <label className="flex items-center gap-2 text-tenue">
        Hasta
        <input
          type="date"
          name="hasta"
          value={formState.hasta}
          onChange={onInputChange}
          required
          className={campo}
        />
      </label>
      <input
        name="grupo"
        value={formState.grupo}
        onChange={onInputChange}
        placeholder="Grupo (opcional)"
        className={campo}
      />

      <button className="rounded bg-primario px-4 py-2 text-white">Crear</button>
      {error && <p className="text-primario">{error}</p>}
    </form>
  )
}

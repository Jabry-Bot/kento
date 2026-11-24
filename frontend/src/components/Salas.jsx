import { useEffect, useState } from 'react'
import { acceder, primerError } from '../api/cliente'
import { useForm } from '../hooks/useForm'

export const Salas = ({ gimnasioId }) => {
  const [salas, setSalas] = useState([])
  const [error, setError] = useState(null)
  const { nombre, formState, onInputChange, onResetForm } = useForm({ nombre: '' })
  const ruta = `/api/gimnasios/${gimnasioId}/salas/`

  useEffect(() => {
    const cargarSalas = async () => {
      const resp = await acceder(ruta)
      setSalas(await resp.json())
    }
    cargarSalas()
  }, [ruta])

  const crear = async (e) => {
    e.preventDefault()

    const resp = await acceder(ruta, { method: 'POST', body: JSON.stringify(formState) })
    const datos = await resp.json()

    if (!resp.ok) {
      setError(primerError(datos))
      return
    }
    setSalas([...salas, datos])
    setError(null)
    onResetForm()
  }

  const renombrar = async (sala) => {
    const nuevo = window.prompt('Nuevo nombre de la sala', sala.nombre)
    if (!nuevo || nuevo === sala.nombre) return

    const resp = await acceder(`${ruta}${sala.id}/`, {
      method: 'PATCH',
      body: JSON.stringify({ nombre: nuevo }),
    })
    const datos = await resp.json()

    if (!resp.ok) {
      setError(primerError(datos))
      return
    }
    setSalas(salas.map((s) => (s.id === sala.id ? datos : s)))
    setError(null)
  }

  const borrar = async (sala) => {
    if (!window.confirm(`¿Borrar la sala ${sala.nombre}?`)) return

    const resp = await acceder(`${ruta}${sala.id}/`, { method: 'DELETE' })

    if (resp.ok) setSalas(salas.filter((s) => s.id !== sala.id))
  }

  return (
    <section className="flex w-full max-w-sm flex-col gap-3">
      <h2 className="text-xl font-bold text-tinta">Salas ({salas.length})</h2>

      <ul className="flex flex-col gap-2">
        {salas.map((sala) => (
          <li
            key={sala.id}
            className="flex items-center gap-3 rounded border border-borde bg-superficie p-3"
          >
            <span className="flex-1 text-tinta">{sala.nombre}</span>
            <button onClick={() => renombrar(sala)} className="text-tenue underline">
              Renombrar
            </button>
            <button onClick={() => borrar(sala)} className="text-primario underline">
              Borrar
            </button>
          </li>
        ))}
      </ul>

      <form onSubmit={crear} className="flex gap-2">
        <input
          name="nombre"
          value={nombre}
          onChange={onInputChange}
          placeholder="Tatami grande"
          required
          className="flex-1 rounded border border-borde bg-superficie px-3 py-2"
        />
        <button className="rounded bg-primario px-4 py-2 text-white">Añadir</button>
      </form>
      {error && <p className="text-primario">{error}</p>}
    </section>
  )
}

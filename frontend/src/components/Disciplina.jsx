import { useEffect, useState } from 'react'
import { acceder, primerError } from '../api/cliente'
import { useForm } from '../hooks/useForm'
import { Grado } from './Grado'
import { AlumnosDisciplina } from './AlumnosDisciplina'

export const Disciplina = ({ ruta, gimnasioId, disciplinaId, alBorrar, esPropietario }) => {
  const [disciplina, setDisciplina] = useState(null)
  const [tipos, setTipos] = useState([])
  const [version, setVersion] = useState(0)
  const [error, setError] = useState(null)
  const bloqueForm = useForm({ nombre: '' })
  const gradoForm = useForm({ nombre: '', color: '#ffffff', padre: '' })

  useEffect(() => {
    const cargarDisciplina = async () => {
      const resp = await acceder(`${ruta}disciplinas/${disciplinaId}/`)
      setDisciplina(await resp.json())
    }
    cargarDisciplina()
  }, [ruta, disciplinaId, version])

  useEffect(() => {
    const cargarTipos = async () => {
      const resp = await acceder(`${ruta}tipos-requisito/`)
      setTipos(await resp.json())
    }
    cargarTipos()
  }, [ruta])

  const enviar = async (url, opciones) => {
    const resp = await acceder(url, opciones)

    if (!resp.ok) {
      setError(primerError(await resp.json()))
      return false
    }
    setError(null)
    setVersion(version + 1)
    return true
  }

  const borrar = async (url, texto) => {
    if (!window.confirm(`¿Borrar ${texto}?`)) return
    await enviar(url, { method: 'DELETE' })
  }

  const borrarDisciplina = async () => {
    if (!window.confirm(`¿Borrar ${disciplina.nombre}?`)) return

    const resp = await acceder(`${ruta}disciplinas/${disciplinaId}/`, { method: 'DELETE' })

    if (!resp.ok) {
      setError(primerError(await resp.json()))
      return
    }
    alBorrar()
  }

  const crearBloque = async (e) => {
    e.preventDefault()

    const ok = await enviar(`${ruta}disciplinas/${disciplinaId}/bloques/`, {
      method: 'POST',
      body: JSON.stringify({ ...bloqueForm.formState, orden: disciplina.bloques.length + 1 }),
    })
    if (ok) bloqueForm.onResetForm()
  }

  const crearGrado = async (e) => {
    e.preventDefault()

    const { nombre, color, padre } = gradoForm.formState
    const ok = await enviar(`${ruta}disciplinas/${disciplinaId}/grados/`, {
      method: 'POST',
      body: JSON.stringify({
        nombre,
        color,
        padre: padre || null,
        orden: disciplina.grados.length + 1,
      }),
    })
    if (ok) gradoForm.onResetForm()
  }

  if (!disciplina) return <p className="text-tenue">Cargando...</p>

  const principales = disciplina.grados.filter((g) => !g.padre)
  const subgrados = (grado) => disciplina.grados.filter((g) => g.padre === grado.id)

  const pintarGrado = (grado) => (
    <Grado
      grado={grado}
      bloques={disciplina.bloques}
      tipos={tipos}
      ruta={ruta}
      enviar={enviar}
      borrar={borrar}
    />
  )

  return (
    <section className="flex w-full max-w-sm flex-col gap-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-tinta">
          {disciplina.nombre} ({disciplina.arte_nombre})
        </h2>
        {esPropietario && (
          <button onClick={borrarDisciplina} className="text-primario underline">
            Borrar
          </button>
        )}
      </div>
      {error && <p className="text-primario">{error}</p>}

      <h3 className="font-bold text-tinta">Bloques</h3>
      <ul className="flex flex-col gap-1">
        {disciplina.bloques.map((bloque) => (
          <li
            key={bloque.id}
            className="flex justify-between rounded border border-borde bg-superficie px-3 py-2"
          >
            <span className="text-tinta">{bloque.nombre}</span>
            <button
              onClick={() => borrar(`${ruta}bloques/${bloque.id}/`, bloque.nombre)}
              className="text-tenue underline"
            >
              Borrar
            </button>
          </li>
        ))}
      </ul>
      <form onSubmit={crearBloque} className="flex gap-2">
        <input
          name="nombre"
          value={bloqueForm.nombre}
          onChange={bloqueForm.onInputChange}
          placeholder="Kata"
          required
          className="flex-1 rounded border border-borde bg-superficie px-3 py-2"
        />
        <button className="rounded bg-primario px-4 py-2 text-white">Añadir</button>
      </form>

      <h3 className="font-bold text-tinta">Grados</h3>
      {principales.map((grado) => (
        <div key={grado.id} className="flex flex-col gap-2">
          {pintarGrado(grado)}
          {subgrados(grado).map((sub) => (
            <div key={sub.id} className="ml-6">
              {pintarGrado(sub)}
            </div>
          ))}
        </div>
      ))}
      <form onSubmit={crearGrado} className="flex flex-col gap-2">
        <div className="flex gap-2">
          <input
            name="nombre"
            value={gradoForm.nombre}
            onChange={gradoForm.onInputChange}
            placeholder="Blanco"
            required
            className="flex-1 rounded border border-borde bg-superficie px-3 py-2"
          />
          <input
            type="color"
            name="color"
            value={gradoForm.color}
            onChange={gradoForm.onInputChange}
            className="h-10 w-12"
          />
        </div>
        <div className="flex gap-2">
          <select
            name="padre"
            value={gradoForm.padre}
            onChange={gradoForm.onInputChange}
            className="flex-1 rounded border border-borde bg-superficie px-3 py-2"
          >
            <option value="">Grado principal</option>
            {principales.map((g) => (
              <option key={g.id} value={g.id}>
                Subgrado de {g.nombre}
              </option>
            ))}
          </select>
          <button className="rounded bg-primario px-4 py-2 text-white">Añadir</button>
        </div>
      </form>
      <AlumnosDisciplina
        gimnasioId={gimnasioId}
        ruta={ruta}
        disciplinaId={disciplinaId}
        grados={disciplina.grados}
      />
    </section>
  )
}

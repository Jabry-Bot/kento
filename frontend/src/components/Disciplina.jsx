import { useEffect, useState } from 'react'
import { AlertDialog, Button, Card } from '@heroui/react'
import { acceder, primerError } from '../api/cliente'
import { useForm } from '../hooks/useForm'
import { Grado } from './Grado'
import { AlumnosDisciplina } from './AlumnosDisciplina'

export const Disciplina = ({ ruta, gimnasioId, disciplinaId, alBorrar, esPropietario }) => {
  const [disciplina, setDisciplina] = useState(null)
  const [tipos, setTipos] = useState([])
  const [version, setVersion] = useState(0)
  const [error, setError] = useState(null)
  const [aBorrar, setABorrar] = useState(null)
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

  const borrar = (url, texto) => {
    setABorrar({ url, texto, esDisciplina: false })
  }

  const borrarDisciplina = () => {
    setABorrar({
      url: `${ruta}disciplinas/${disciplinaId}/`,
      texto: disciplina.nombre,
      esDisciplina: true,
    })
  }

  const confirmarBorrado = async () => {
    const { url, esDisciplina } = aBorrar
    setABorrar(null)

    if (esDisciplina) {
      const resp = await acceder(url, { method: 'DELETE' })
      if (!resp.ok) {
        setError(primerError(await resp.json()))
        return
      }
      alBorrar()
      return
    }
    await enviar(url, { method: 'DELETE' })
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
    <div className="flex w-full max-w-3xl flex-col gap-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="titulo text-2xl">{disciplina.nombre}</h2>
          <p className="text-tenue">{disciplina.arte_nombre}</p>
        </div>
        {esPropietario && (
          <Button size="sm" variant="danger-soft" onPress={borrarDisciplina}>
            Borrar disciplina
          </Button>
        )}
      </div>
      {error && <p className="rounded-2xl bg-primario/10 px-4 py-3 text-primario">{error}</p>}

      <Card>
        <Card.Header>
          <Card.Title className="text-lg">Bloques</Card.Title>
          <Card.Description>
            Cómo se agrupan los objetivos: técnica, kata, combate…
          </Card.Description>
        </Card.Header>
        <Card.Content className="gap-3">
          <ul className="flex flex-wrap gap-2">
            {disciplina.bloques.map((bloque) => (
              <li
                key={bloque.id}
                className="flex items-center gap-1 rounded-full bg-elevada py-1 pr-1 pl-3 text-sm text-tinta"
              >
                {bloque.nombre}
                <button
                  onClick={() => borrar(`${ruta}bloques/${bloque.id}/`, bloque.nombre)}
                  aria-label={`Borrar ${bloque.nombre}`}
                  className="h-6 w-6 rounded-full text-tenue hover:bg-borde hover:text-tinta"
                >
                  ×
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
              className="campo flex-1"
            />
            <Button type="submit" variant="secondary">
              Añadir
            </Button>
          </form>
        </Card.Content>
      </Card>

      <Card>
        <Card.Header>
          <Card.Title className="text-lg">Grados</Card.Title>
          <Card.Description>Pulsa un grado para ver sus requisitos y objetivos.</Card.Description>
        </Card.Header>
        <Card.Content className="gap-2">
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
          <form onSubmit={crearGrado} className="mt-2 flex flex-col gap-2 sm:flex-row">
            <input
              name="nombre"
              value={gradoForm.nombre}
              onChange={gradoForm.onInputChange}
              placeholder="Blanco"
              required
              className="campo flex-1"
            />
            <div className="flex gap-2">
              <input
                type="color"
                name="color"
                value={gradoForm.color}
                onChange={gradoForm.onInputChange}
                aria-label="Color"
                className="h-11 w-12 cursor-pointer rounded-xl bg-elevada p-1"
              />
              <select
                name="padre"
                value={gradoForm.padre}
                onChange={gradoForm.onInputChange}
                className="campo flex-1"
              >
                <option value="">Grado principal</option>
                {principales.map((g) => (
                  <option key={g.id} value={g.id}>
                    Subgrado de {g.nombre}
                  </option>
                ))}
              </select>
              <Button type="submit" variant="secondary">
                Añadir
              </Button>
            </div>
          </form>
        </Card.Content>
      </Card>

      <AlumnosDisciplina
        gimnasioId={gimnasioId}
        ruta={ruta}
        disciplinaId={disciplinaId}
        grados={disciplina.grados}
      />

      <AlertDialog.Backdrop isOpen={aBorrar !== null} onOpenChange={() => setABorrar(null)}>
        <AlertDialog.Container>
          <AlertDialog.Dialog className="sm:max-w-sm">
            <AlertDialog.Header>
              <AlertDialog.Heading>¿Borrar {aBorrar?.texto}?</AlertDialog.Heading>
            </AlertDialog.Header>
            <AlertDialog.Body>
              <p className="text-tenue">No se puede deshacer.</p>
            </AlertDialog.Body>
            <AlertDialog.Footer>
              <Button slot="close" variant="tertiary">
                Cancelar
              </Button>
              <Button variant="danger" onPress={confirmarBorrado}>
                Borrar
              </Button>
            </AlertDialog.Footer>
          </AlertDialog.Dialog>
        </AlertDialog.Container>
      </AlertDialog.Backdrop>
    </div>
  )
}

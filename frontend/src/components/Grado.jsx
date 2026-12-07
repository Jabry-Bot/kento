import { useState } from 'react'
import { Button, Chip } from '@heroui/react'
import { useForm } from '../hooks/useForm'
import { FormularioRequisito } from './FormularioRequisito'

export const Grado = ({ grado, bloques, tipos, ruta, enviar, borrar }) => {
  const [abierto, setAbierto] = useState(false)
  const { titulo, bloque, formState, onInputChange, onResetForm } = useForm({
    titulo: '',
    bloque: '',
  })

  const crearRequisito = (requisito) =>
    enviar(`${ruta}grados/${grado.id}/requisitos/`, {
      method: 'POST',
      body: JSON.stringify(requisito),
    })

  const crearObjetivo = async (e) => {
    e.preventDefault()

    const ok = await enviar(`${ruta}grados/${grado.id}/objetivos/`, {
      method: 'POST',
      body: JSON.stringify({ ...formState, orden: grado.objetivos.length + 1 }),
    })
    if (ok) onResetForm()
  }

  const cambiarGrado = (campos) =>
    enviar(`${ruta}grados/${grado.id}/`, {
      method: 'PATCH',
      body: JSON.stringify(campos),
    })

  const cambiarNivel = (e) => {
    const nivel = Number(e.target.value)
    if (nivel !== grado.nivel) cambiarGrado({ nivel })
  }

  const textoRequisito = (requisito) => {
    const tipo = tipos.find((t) => t.tipo === requisito.tipo)
    const valores = Object.entries(requisito.parametros).map(
      ([clave, valor]) => `${clave}: ${valor}`,
    )
    return `${tipo ? tipo.texto : requisito.tipo} (${valores.join(', ')})`
  }

  const nombreBloque = (id) => bloques.find((b) => b.id === id)?.nombre

  return (
    <div className="rounded-2xl bg-elevada">
      <div className="flex items-center gap-3 p-3">
        <span
          className="h-6 w-6 shrink-0 rounded-full ring-1 ring-borde"
          style={{ backgroundColor: grado.color || 'transparent' }}
        />
        <button
          onClick={() => setAbierto(!abierto)}
          className="flex flex-1 flex-col text-left font-semibold text-tinta"
        >
          {grado.nombre}
          <span className="text-sm font-normal text-tenue">
            {grado.objetivos.length} objetivos · {grado.requisitos.length} requisitos
          </span>
        </button>
        {grado.nivel >= 50 && (
          <Chip size="sm" variant="soft">
            Avanzado
          </Chip>
        )}
        <span className="text-tenue">{abierto ? '▴' : '▾'}</span>
      </div>

      {abierto && (
        <div className="flex flex-col gap-5 border-t border-borde p-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="etiqueta">
              Se consigue con
              <select
                value={grado.tipo_ascenso}
                onChange={(e) => cambiarGrado({ tipo_ascenso: e.target.value })}
                className="campo bg-fondo"
              >
                <option value="examen_club">Examen del club</option>
                <option value="examen_federacion">Examen de federación</option>
                <option value="entrenador">Decisión del entrenador</option>
              </select>
            </label>
            <label className="etiqueta">
              Nivel de 0 a 100
              <input
                type="number"
                min="0"
                max="100"
                defaultValue={grado.nivel}
                onBlur={cambiarNivel}
                className="campo bg-fondo"
              />
              <span className="text-xs font-normal">
                Desde 50 cuenta como Avanzado en los torneos.
              </span>
            </label>
          </div>

          <section className="flex flex-col gap-2">
            <h4 className="subtitulo text-base">Requisitos</h4>
            <ul className="flex flex-col gap-1">
              {grado.requisitos.map((requisito) => (
                <li key={requisito.id} className="flex items-center justify-between gap-2">
                  <span className="text-tinta">{textoRequisito(requisito)}</span>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-tenue"
                    onPress={() => borrar(`${ruta}requisitos/${requisito.id}/`, 'el requisito')}
                  >
                    Borrar
                  </Button>
                </li>
              ))}
            </ul>
            <FormularioRequisito tipos={tipos} alEnviar={crearRequisito} />
          </section>

          <section className="flex flex-col gap-2">
            <h4 className="subtitulo text-base">Objetivos</h4>
            <ul className="flex flex-col gap-1">
              {grado.objetivos.map((objetivo) => (
                <li key={objetivo.id} className="flex items-center justify-between gap-2">
                  <span className="text-tinta">
                    {objetivo.titulo}{' '}
                    <span className="text-sm text-tenue">· {nombreBloque(objetivo.bloque)}</span>
                  </span>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-tenue"
                    onPress={() => borrar(`${ruta}objetivos/${objetivo.id}/`, objetivo.titulo)}
                  >
                    Borrar
                  </Button>
                </li>
              ))}
            </ul>
            <form onSubmit={crearObjetivo} className="flex flex-col gap-2 sm:flex-row">
              <input
                name="titulo"
                value={titulo}
                onChange={onInputChange}
                placeholder="Low kick"
                required
                className="campo flex-1 bg-fondo"
              />
              <div className="flex gap-2">
                <select
                  name="bloque"
                  value={bloque}
                  onChange={onInputChange}
                  required
                  className="campo flex-1 bg-fondo"
                >
                  <option value="">Bloque</option>
                  {bloques.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.nombre}
                    </option>
                  ))}
                </select>
                <Button type="submit" variant="secondary">
                  Añadir
                </Button>
              </div>
            </form>
          </section>

          <Button
            size="sm"
            variant="danger-soft"
            className="self-start"
            onPress={() => borrar(`${ruta}grados/${grado.id}/`, grado.nombre)}
          >
            Borrar grado
          </Button>
        </div>
      )}
    </div>
  )
}

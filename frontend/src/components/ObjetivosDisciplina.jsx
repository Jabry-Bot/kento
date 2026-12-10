import { useEffect, useState } from 'react'
import { AlertDialog, Button, Chip, ProgressBar } from '@heroui/react'
import { acceder, primerError } from '../api/cliente'
import { DialogoTexto } from './DialogoTexto'

const ESTADOS = {
  superado: { texto: 'Superado', color: 'bg-green-500/15 text-green-400' },
  en_progreso: { texto: 'En progreso', color: 'bg-amber-500/15 text-amber-400' },
  pendiente: { texto: 'Pendiente', color: 'bg-elevada text-tenue' },
}

export const ObjetivosDisciplina = ({ gimnasioId, disciplina, usuarioId, editable, alSubir }) => {
  const [progreso, setProgreso] = useState(null)
  const [error, setError] = useState(null)
  const [cambios, setCambios] = useState(0)
  const [anotando, setAnotando] = useState(null)
  const ruta = `/api/gimnasios/${gimnasioId}/temario/disciplinas/${disciplina.id}/alumnos/${usuarioId}/`

  useEffect(() => {
    const cargar = async () => {
      const resp = await acceder(ruta)
      if (resp.ok) setProgreso(await resp.json())
    }
    cargar()
  }, [ruta, cambios])

  if (!progreso) return null

  const enviar = async (url, opciones) => {
    const resp = await acceder(url, opciones)
    if (!resp.ok) {
      setError(primerError(await resp.json()))
      return false
    }
    setError(null)
    setCambios(cambios + 1)
    return true
  }

  const evaluar = (objetivo, cambio) =>
    enviar(`${ruta}objetivos/${objetivo.id}/`, {
      method: 'PUT',
      body: JSON.stringify({ estado: objetivo.estado, nota: objetivo.nota, ...cambio }),
    })

  const anotar = (nota) => {
    evaluar(anotando, { nota })
    setAnotando(null)
  }

  const cambiarVistoBueno = (requisito) =>
    enviar(`${ruta}visto-bueno/`, { method: requisito.cumple ? 'DELETE' : 'POST' })

  const ascender = async () => {
    if (await enviar(`${ruta}ascender/`, { method: 'POST' })) alSubir()
  }

  const superados = progreso.objetivos.filter((o) => o.estado === 'superado').length
  const total = progreso.objetivos.length
  const bloques = [...new Set(progreso.objetivos.map((o) => o.bloque))]
  const subirAMano = editable && progreso.siguiente && progreso.tipo_ascenso !== 'examen_club'

  return (
    <section className="tarjeta flex w-full flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="subtitulo">{disciplina.nombre}</h2>
          <p className="text-sm text-tenue">
            {progreso.siguiente
              ? `${progreso.grado} → ${progreso.siguiente}`
              : `${progreso.grado} · último grado`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {progreso.listo && (
            <Chip color="success" variant="soft">
              Listo para {progreso.siguiente}
            </Chip>
          )}
          {subirAMano && (
            <AlertDialog>
              <Button size="sm">Subir a {progreso.siguiente}</Button>
              <AlertDialog.Backdrop>
                <AlertDialog.Container>
                  <AlertDialog.Dialog className="sm:max-w-sm">
                    <AlertDialog.Header>
                      <AlertDialog.Heading>¿Subir a {progreso.siguiente}?</AlertDialog.Heading>
                    </AlertDialog.Header>
                    <AlertDialog.Body>
                      <p>Quedará en su historial de grados como decisión del entrenador.</p>
                    </AlertDialog.Body>
                    <AlertDialog.Footer>
                      <Button slot="close" variant="tertiary">
                        Cancelar
                      </Button>
                      <Button slot="close" onPress={ascender}>
                        Subir
                      </Button>
                    </AlertDialog.Footer>
                  </AlertDialog.Dialog>
                </AlertDialog.Container>
              </AlertDialog.Backdrop>
            </AlertDialog>
          )}
        </div>
      </div>

      {total > 0 && (
        <ProgressBar
          value={superados}
          maxValue={total}
          color="success"
          aria-label="Objetivos superados"
        >
          <div className="flex justify-between text-sm">
            <span className="text-tenue">Objetivos del siguiente grado</span>
            <span className="font-semibold text-tinta">
              {superados} de {total}
            </span>
          </div>
          <ProgressBar.Track>
            <ProgressBar.Fill />
          </ProgressBar.Track>
        </ProgressBar>
      )}

      {progreso.requisitos.length > 0 && (
        <ul className="grid gap-2 sm:grid-cols-2">
          {progreso.requisitos.map((requisito) => (
            <li key={requisito.tipo} className="flex items-center gap-3 rounded-2xl bg-elevada p-3">
              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-bold ${
                  requisito.cumple ? 'bg-green-500/15 text-green-400' : 'bg-fondo text-tenue'
                }`}
              >
                {requisito.cumple ? '✓' : '·'}
              </span>
              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <span className="text-sm text-tinta">{requisito.texto}</span>
                {requisito.avance && (
                  <ProgressBar
                    size="sm"
                    value={Math.min(requisito.avance.actual, requisito.avance.meta)}
                    maxValue={requisito.avance.meta || 1}
                    color={requisito.cumple ? 'success' : 'accent'}
                    aria-label={requisito.texto}
                  >
                    <span className="text-xs text-tenue">
                      {requisito.avance.actual} de {requisito.avance.meta} {requisito.avance.unidad}
                    </span>
                    <ProgressBar.Track>
                      <ProgressBar.Fill />
                    </ProgressBar.Track>
                  </ProgressBar>
                )}
              </div>
              {editable && requisito.tipo === 'aprobacion' && (
                <Button
                  size="sm"
                  variant={requisito.cumple ? 'ghost' : 'secondary'}
                  onPress={() => cambiarVistoBueno(requisito)}
                >
                  {requisito.cumple ? 'Quitar' : 'Dar visto bueno'}
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}

      {bloques.map((bloque) => (
        <div key={bloque} className="flex flex-col gap-1">
          <h3 className="text-xs font-bold tracking-wide text-tenue uppercase">{bloque}</h3>
          <ul className="flex flex-col divide-y divide-borde">
            {progreso.objetivos
              .filter((objetivo) => objetivo.bloque === bloque)
              .map((objetivo) => (
                <li key={objetivo.id} className="flex flex-wrap items-center gap-3 py-2.5">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-tinta">
                      {objetivo.titulo}
                      {objetivo.obligatorio && <span className="text-primario"> *</span>}
                    </p>
                    {objetivo.nota && <p className="text-xs text-tenue italic">{objetivo.nota}</p>}
                  </div>
                  {editable ? (
                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-tenue"
                        onPress={() => setAnotando(objetivo)}
                      >
                        Nota
                      </Button>
                      <select
                        value={objetivo.estado}
                        onChange={(e) => evaluar(objetivo, { estado: e.target.value })}
                        className={`chapa cursor-pointer border-0 ${ESTADOS[objetivo.estado].color}`}
                      >
                        {Object.entries(ESTADOS).map(([valor, estado]) => (
                          <option key={valor} value={valor}>
                            {estado.texto}
                          </option>
                        ))}
                      </select>
                    </div>
                  ) : (
                    <span className={`chapa ${ESTADOS[objetivo.estado].color}`}>
                      {ESTADOS[objetivo.estado].texto}
                    </span>
                  )}
                </li>
              ))}
          </ul>
        </div>
      ))}
      {progreso.siguiente && total === 0 && (
        <p className="text-sm text-tenue">El siguiente grado todavía no tiene objetivos.</p>
      )}
      {error && <p className="text-sm text-primario">{error}</p>}

      {anotando && (
        <DialogoTexto
          titulo={anotando.titulo}
          etiqueta="Nota para el alumno"
          boton="Guardar nota"
          inicial={anotando.nota}
          alCerrar={() => setAnotando(null)}
          alAceptar={anotar}
        />
      )}
    </section>
  )
}

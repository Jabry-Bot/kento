import { useState } from 'react'
import { acceder, primerError } from '../api/cliente'
import { useForm } from '../hooks/useForm'

export const EditarGimnasio = ({ gimnasio, alGuardar }) => {
  const { nombre, ciudad, onInputChange } = useForm({
    nombre: gimnasio.nombre,
    ciudad: gimnasio.ciudad,
  })
  const [logo, setLogo] = useState(null)
  const [mensaje, setMensaje] = useState(null)

  const guardar = async (e) => {
    e.preventDefault()

    const datosForm = new FormData()
    datosForm.append('nombre', nombre)
    datosForm.append('ciudad', ciudad)
    if (logo) datosForm.append('logo', logo)

    const resp = await acceder(`/api/gimnasios/${gimnasio.id}/gestion/`, {
      method: 'PATCH',
      body: datosForm,
    })
    const datos = await resp.json()

    if (!resp.ok) {
      setMensaje(primerError(datos))
      return
    }
    alGuardar({ ...datos, rol: gimnasio.rol })
    setMensaje('Guardado')
  }

  return (
    <form onSubmit={guardar} className="flex w-full max-w-sm flex-col gap-3">
      <h2 className="text-xl font-bold text-tinta">Datos del gimnasio</h2>

      {gimnasio.logo && (
        <img src={gimnasio.logo} alt="" className="h-20 w-20 rounded object-cover" />
      )}
      <input
        type="file"
        accept="image/*"
        onChange={(e) => setLogo(e.target.files[0])}
        className="text-tenue"
      />

      <input
        name="nombre"
        value={nombre}
        onChange={onInputChange}
        placeholder="Nombre del gimnasio"
        required
        className="rounded border border-borde bg-superficie px-3 py-2"
      />
      <input
        name="ciudad"
        value={ciudad}
        onChange={onInputChange}
        placeholder="Ciudad"
        className="rounded border border-borde bg-superficie px-3 py-2"
      />

      <button type="submit" className="rounded bg-primario px-4 py-2 text-white">
        Guardar
      </button>
      {mensaje && <p className="text-tenue">{mensaje}</p>}
    </form>
  )
}

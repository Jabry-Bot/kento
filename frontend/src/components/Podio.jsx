import { ALTURA_PUESTO, COLOR_PUESTO, PUESTOS } from '../utils/torneo'

export const Podio = ({ podio }) => {
  const oro = podio.filter((puesto) => puesto.puesto === 'oro')
  const plata = podio.filter((puesto) => puesto.puesto === 'plata')
  const bronces = podio.filter((puesto) => puesto.puesto === 'bronce')
  const enOrden = [...plata, ...oro, ...bronces]

  return (
    <div className="flex items-end justify-center gap-2 rounded-2xl bg-elevada px-3 pt-5">
      {enOrden.map((puesto) => (
        <div key={puesto.puesto + puesto.nombre} className="flex w-24 flex-col items-center gap-2">
          <span className="text-center text-sm leading-tight font-semibold text-tinta">
            {puesto.nombre}
          </span>
          <div
            className={`flex w-full justify-center rounded-t-xl pt-2 text-xs font-bold text-fondo ${
              COLOR_PUESTO[puesto.puesto]
            } ${ALTURA_PUESTO[puesto.puesto]}`}
          >
            {PUESTOS[puesto.puesto]}
          </div>
        </div>
      ))}
    </div>
  )
}

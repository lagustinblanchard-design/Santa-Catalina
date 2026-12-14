import { fecha, recibosDe, usd } from '@/lib/mi-lote'
import { conSesion, loteElegido, type Busqueda } from '../datos'

export default async function Recibos(props: Busqueda) {
  const { lote } = await loteElegido(props)
  if (!lote) return null
  const { recibos } = await conSesion(() => recibosDe(lote.id))
  return (
    <div className="space-y-3">
      {recibos.length === 0 ? (
        <p className="rounded-xl bg-white p-5 text-sm">Todavía no hay recibos cargados para este lote.</p>
      ) : (
        <ul className="divide-y divide-paye-bone overflow-hidden rounded-xl bg-white">
          {recibos.map((r) => (
            <li key={r.nro} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
              <div>
                <p className="font-medium">Recibo {r.nro}</p>
                <p className="text-paye-gray-mid">
                  {fecha(r.fecha, true)}
                  {r.concepto && <> · {/^\d+$/.test(r.concepto) ? `cuota ${r.concepto}` : r.concepto}</>}
                  {r.metodo && <> · {r.metodo}</>}
                </p>
              </div>
              <p className="font-semibold">{usd(r.monto_usd)}</p>
            </li>
          ))}
        </ul>
      )}
      <p className="text-xs text-paye-gray-mid">Si necesitás la copia de un recibo, pedila desde Contacto.</p>
    </div>
  )
}

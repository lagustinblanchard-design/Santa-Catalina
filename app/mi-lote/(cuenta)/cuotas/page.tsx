import { cuotasDe, fecha, usd } from '@/lib/mi-lote'
import { conSesion, loteElegido, type Busqueda } from '../datos'

const ESTADO: Record<string, string> = { pagada: 'Pagada', parcial: 'Pago parcial', pendiente: 'Pendiente' }

export default async function Cuotas(props: Busqueda) {
  const { lote } = await loteElegido(props)
  if (!lote) return null
  const { cuotas } = await conSesion(() => cuotasDe(lote.id))
  if (cuotas.length === 0) return <p className="rounded-xl bg-white p-5 text-sm">Este lote no tiene plan de cuotas.</p>
  return (
    <div className="overflow-hidden rounded-xl bg-white">
      <table className="w-full text-sm">
        <thead className="bg-paye-graphite text-left text-paye-bone">
          <tr>
            <th className="px-3 py-2">N°</th>
            <th className="px-3 py-2">Vence</th>
            <th className="px-3 py-2 text-right">Monto</th>
            <th className="px-3 py-2">Estado</th>
          </tr>
        </thead>
        <tbody>
          {cuotas.map((c) => (
            <tr key={c.nro} className="border-t border-paye-bone">
              <td className="px-3 py-2">{c.nro}</td>
              <td className="px-3 py-2">{fecha(c.vencimiento, true)}</td>
              <td className="px-3 py-2 text-right">{usd(c.monto_usd)}</td>
              <td className={`px-3 py-2 ${c.vencida ? 'font-semibold text-paye-red' : c.estado === 'pagada' ? 'text-[#3A6B45]' : ''}`}>
                {c.vencida ? 'Vencida' : ESTADO[c.estado] || c.estado}
                {c.estado === 'parcial' && <span className="block text-xs text-paye-gray-mid">faltan {usd(c.falta_usd)}</span>}
                {c.estado === 'pagada' && c.fecha_pago && <span className="block text-xs text-paye-gray-mid">el {fecha(c.fecha_pago, true)}</span>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

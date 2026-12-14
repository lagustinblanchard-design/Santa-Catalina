import { fecha, usd } from '@/lib/mi-lote'
import { loteElegido, type Busqueda } from '../datos'
import { PlanoLote } from '../plano'

const ESTADO: Record<string, string> = {
  financiando: 'En cuotas',
  libre_de_deuda: 'Pagado en su totalidad',
  contado: 'Pagado al contado',
}

export default async function Inicio(props: Busqueda) {
  const { datos, lote: l } = await loteElegido(props)
  if (!l) return null
  const pct = Math.max(0, Math.min(100, l.pct_pagado))
  return (
    <div className="space-y-5">
      <section className="space-y-4 rounded-xl bg-white p-5">
        <div className="flex items-baseline justify-between gap-3">
          <h1 className="text-xl font-semibold">
            Manzana {l.mz} · Lote {l.lote}
          </h1>
          <span className="text-sm text-paye-gray-mid">{ESTADO[l.estado] || l.estado}</span>
        </div>
        <div>
          <div className="h-3 overflow-hidden rounded-full bg-paye-bone">
            <div className="h-full bg-paye-red" style={{ width: `${pct}%` }} />
          </div>
          <p className="mt-1 text-sm text-paye-gray-mid">Llevás pagado el {Math.round(pct)}% del lote</p>
        </div>
        <dl className="grid grid-cols-2 gap-4">
          <div>
            <dt className="text-xs uppercase tracking-wide text-paye-gray-mid">Pagaste</dt>
            <dd className="text-2xl font-semibold">{usd(l.pagado_usd)}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wide text-paye-gray-mid">Te falta</dt>
            <dd className="text-2xl font-semibold">{usd(l.falta_usd)}</dd>
          </div>
        </dl>
        {l.cuotas_total > 0 && (
          <p className="text-sm">
            Cuotas pagadas: <strong>{l.cuotas_pagadas} de {l.cuotas_total}</strong>
            {l.cuota_parcial && <> · la cuota {l.cuota_parcial.nro} tiene un pago parcial, faltan {usd(l.cuota_parcial.falta_usd)}</>}
          </p>
        )}
        {l.entrega_pendiente_usd > 0 && <p className="text-sm">Queda pendiente de la entrega: {usd(l.entrega_pendiente_usd)}</p>}
      </section>

      {l.proxima_cuota && (
        <section className={`rounded-xl p-5 ${l.proxima_cuota.vencida ? 'border-2 border-paye-red bg-white' : 'bg-white'}`}>
          <h2 className="text-sm uppercase tracking-wide text-paye-gray-mid">Próxima cuota</h2>
          <p className="mt-1 text-lg">
            Cuota {l.proxima_cuota.nro}: <strong>{usd(l.proxima_cuota.monto_usd)}</strong>
            {l.proxima_cuota.vencimiento && <>, vence el {fecha(l.proxima_cuota.vencimiento)}</>}
          </p>
          {l.cuotas_vencidas > 0 && (
            <p className="mt-2 text-sm text-paye-red">
              Tenés {l.cuotas_vencidas === 1 ? 'una cuota vencida' : `${l.cuotas_vencidas} cuotas vencidas`}. Si ya pagaste, avisanos desde Contacto.
            </p>
          )}
        </section>
      )}

      <section className="flex flex-col items-center gap-4 rounded-xl bg-white p-5 sm:flex-row">
        <PlanoLote mz={l.mz} lote={l.lote} />
        <div className="space-y-1 text-sm">
          <p className="font-semibold">{l.proyecto_nombre}</p>
          {l.m2 && <p>Superficie: {l.m2} m²</p>}
          {l.valor_lote_usd > 0 && <p>Valor del lote: {usd(l.valor_lote_usd)}</p>}
          {l.plan_cuotas ? <p>Plan: {l.plan_cuotas} cuotas</p> : null}
          {l.agente && <p>Tu agente: {l.agente.nombre}</p>}
        </div>
      </section>

      {datos.actualizado_en && (
        <p className="text-xs text-paye-gray-mid">Datos actualizados el {fecha(datos.actualizado_en)}.</p>
      )}
    </div>
  )
}

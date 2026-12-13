'use client'

// Vista 3D mínima de un loteo (canvas + leyenda + ficha del lote tocado), para revisar un
// proyecto nuevo antes de armarle su showroom completo como el de /mapa-3d.
import { useState } from 'react'
import LotScene, { type LotFeature } from '@/components/lot-scene/LotScene'
import { STATUS_HEX } from '@/components/lot-scene/constants'
import { STATUS_LABELS, type LotStatus } from '@/lib/data'
import { countByStatus, type Lot } from '@/lib/lots'
import { useProyecto } from '@/lib/proyectos/contexto'
import PlanoLoteo from '@/components/PlanoLoteo'
import Link from 'next/link'
import { rutaTour, tieneTour } from '@/lib/tour360'

export default function LoteoVistaPrevia({ lots }: { lots: Lot[] }) {
  const p = useProyecto()
  const [sel, setSel] = useState<LotFeature | null>(null)
  const [vista, setVista] = useState<'3d' | 'plano'>('3d')
  const conteo = countByStatus(lots)
  const etiqueta = (f: LotFeature) => f.etiqueta ?? String(f.lot)

  return (
    <main className="fixed inset-0 h-dvh w-dvw bg-gray-900">
      <LotScene
        lots={lots}
        initialViewState={{ longitude: p.centro.lng, latitude: p.centro.lat, zoom: 17.6, pitch: 45, bearing: -8 }}
        controller={{ dragRotate: true, touchRotate: true, inertia: 300 }}
        onLotClick={setSel}
      />
      <div className="pointer-events-none absolute left-4 top-4 rounded-lg bg-black/70 px-4 py-3 text-white">
        <p className="text-lg font-bold">{p.nombre}</p>
        <p className="text-xs text-white/70">{p.ciudad} · {lots.length} lotes · vista previa interna</p>
        <ul className="mt-2 space-y-1 text-xs">
          {(Object.keys(conteo) as LotStatus[]).map((s) => (
            <li key={s} className="flex items-center gap-2">
              <span className="inline-block h-3 w-3 rounded-sm" style={{ background: STATUS_HEX[s] }} />
              {STATUS_LABELS[s]}: {conteo[s]}
            </li>
          ))}
        </ul>
      </div>
      <div className="absolute left-1/2 top-4 flex -translate-x-1/2 overflow-hidden rounded-full bg-black/70 text-sm text-white">
        {(['3d', 'plano'] as const).map((v) => (
          <button key={v} onClick={() => setVista(v)}
            className={`px-4 py-1.5 ${vista === v ? 'bg-white font-semibold text-gray-900' : ''}`}>
            {v === '3d' ? 'Vista 3D' : 'Plano'}
          </button>
        ))}
      </div>
      {vista === 'plano' && (
        <div className="absolute inset-0 overflow-auto bg-slate-100 px-4 pb-8 pt-16">
          <div className="mx-auto max-w-5xl rounded-xl bg-white p-4 shadow">
            <h1 className="mb-2 text-lg font-bold text-gray-900">Plano de {p.nombre}</h1>
            <PlanoLoteo lots={lots} />
          </div>
        </div>
      )}
      {vista === '3d' && sel && (
        <div className="absolute right-4 top-4 rounded-lg bg-black/80 px-4 py-3 text-white">
          <button className="float-right ml-4 text-white/60" onClick={() => setSel(null)} aria-label="Cerrar">✕</button>
          <p className="text-base font-bold">Lote {etiqueta(sel)}</p>
          <p className="text-sm">{sel.sqm} m² · {sel.dims} m aprox.</p>
          <p className="text-sm" style={{ color: STATUS_HEX[sel.status] }}>{STATUS_LABELS[sel.status]}</p>
          {tieneTour(p.slug) && (
            <Link href={rutaTour(p.slug, sel.id)} className="mt-2 block rounded border border-white/30 px-3 py-1 text-center text-sm">
              Mirá desde el lote en 360°
            </Link>
          )}
        </div>
      )}
    </main>
  )
}

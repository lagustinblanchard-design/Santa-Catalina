'use client'

// Plano 2D de un loteo, dibujado desde el plano del proyecto (coordenadas del agrimensor,
// no georreferenciado): cada lote con el color de su estado y su número del plano. Sirve
// para cualquier proyecto con lotes como polígonos o rectángulos.
import { useMemo, useState } from 'react'
import { STATUS_LABELS, type LotStatus } from '@/lib/data'
import { contorno } from '@/lib/geo/calibration'
import { countByStatus, type Lot } from '@/lib/lots'
import { useProyecto } from '@/lib/proyectos/contexto'

const FILL: Record<LotStatus, string> = {
  DISPONIBLE: '#bbf7d0', RESERVADO: '#fef08a', VENDIDO: '#fecaca', FIDEICOMISO: '#e9d5ff', NO_COMERCIALIZABLE: '#e5e7eb', CONSULTAR: '#bfdbfe',
}
const STROKE: Record<LotStatus, string> = {
  DISPONIBLE: '#16a34a', RESERVADO: '#ca8a04', VENDIDO: '#dc2626', FIDEICOMISO: '#9333ea', NO_COMERCIALIZABLE: '#9ca3af', CONSULTAR: '#2563eb',
}

export default function PlanoLoteo({ lots }: { lots: Lot[] }) {
  const p = useProyecto()
  const [sel, setSel] = useState<Lot | null>(null)
  const conteo = countByStatus(lots)

  const { formas, vb } = useMemo(() => {
    const formas = lots
      .filter((l) => p.plano.lotes[l.id])
      .map((l) => {
        const pts = contorno(p.plano.lotes[l.id])
        const cx = pts.reduce((a, [x]) => a + x, 0) / pts.length
        const cy = pts.reduce((a, [, y]) => a + y, 0) / pts.length
        return { lot: l, pts, cx, cy }
      })
    const xs = formas.flatMap((f) => f.pts.map(([x]) => x))
    const ys = formas.flatMap((f) => f.pts.map(([, y]) => y))
    const m = 14 // margen para los nombres de calle
    const vb = [Math.min(...xs) - m, Math.min(...ys) - m, Math.max(...xs) - Math.min(...xs) + 2 * m, Math.max(...ys) - Math.min(...ys) + 2 * m]
    return { formas, vb }
  }, [lots, p])

  // Tamaño de letra relativo al plano (metros en Independencia, unidades del PDF en otros).
  const fs = Math.max(vb[2], vb[3]) / 70

  return (
    <div className="w-full">
      <div className="mb-3 flex flex-wrap gap-3 text-xs">
        {(Object.keys(conteo) as LotStatus[]).map((s) => (
          <span key={s} className="flex items-center gap-1.5">
            <span className="inline-block h-3 w-3 rounded-sm border" style={{ background: FILL[s], borderColor: STROKE[s] }} />
            {STATUS_LABELS[s]}: {conteo[s]}
          </span>
        ))}
      </div>
      <svg viewBox={vb.join(' ')} className="h-auto w-full select-none" role="img" aria-label={`Plano de ${p.nombre}`}>
        <rect x={vb[0]} y={vb[1]} width={vb[2]} height={vb[3]} fill="#f8fafc" />
        {(p.plano.calles ?? []).map((c) => (
          <text key={c.nombre} x={c.x} y={c.y} fontSize={fs * 0.9} fill="#64748b" textAnchor="middle"
            dominantBaseline="middle" transform={`rotate(${c.angulo} ${c.x} ${c.y})`} fontStyle="italic">
            {c.nombre}
          </text>
        ))}
        {formas.map(({ lot, pts, cx, cy }) => {
          const activo = sel?.id === lot.id
          return (
            <g key={lot.id} onClick={() => setSel(activo ? null : lot)} className="cursor-pointer">
              <polygon points={pts.map((q) => q.join(',')).join(' ')}
                fill={activo ? STROKE[lot.status] : FILL[lot.status]} stroke={STROKE[lot.status]}
                strokeWidth={fs * 0.12} className="transition-opacity hover:opacity-70" />
              <text x={cx} y={cy} fontSize={fs} textAnchor="middle" dominantBaseline="middle"
                fill={activo ? '#fff' : '#1f2937'} fontWeight={700} pointerEvents="none">
                {lot.etiqueta ?? lot.lot}
              </text>
            </g>
          )
        })}
      </svg>
      {sel && (
        <div className="mt-3 rounded-lg border bg-white px-4 py-3 text-sm shadow-sm">
          <p className="font-bold text-gray-900">Lote {sel.etiqueta ?? sel.lot}</p>
          <p className="text-gray-700">{sel.sqm} m² · {sel.dims} m aprox.</p>
          <p style={{ color: STROKE[sel.status] }}>{STATUS_LABELS[sel.status]}</p>
          {sel.price != null && <p className="font-semibold">USD {sel.price.toLocaleString('es-AR')}</p>}
        </div>
      )}
    </div>
  )
}

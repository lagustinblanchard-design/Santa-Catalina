import GEO from '@/lib/lot_geometry.json'
import { PALETTE, VB } from '@/lib/plano'

const LOTS = GEO.lots as Record<string, number[]>

/** Plano chico del loteo con el lote del comprador marcado. */
export function PlanoLote({ mz, lote }: { mz: string; lote: string }) {
  const clave = `M${Number(mz)}-L${Number(lote)}`
  const mio = LOTS[clave]
  return (
    <svg viewBox={`${VB.x} ${VB.y} ${VB.w} ${VB.h}`} className="h-64 w-auto" role="img" aria-label={`Ubicación de la manzana ${mz}, lote ${lote}`}>
      {Object.entries(LOTS).map(([k, [x1, y1, x2, y2]]) =>
        k === clave ? null : (
          <rect key={k} x={x1} y={y1} width={x2 - x1} height={y2 - y1} fill={PALETTE.neutralFill} stroke={PALETTE.neutralStroke} strokeWidth={1} />
        ),
      )}
      {mio && (
        <rect x={mio[0]} y={mio[1]} width={mio[2] - mio[0]} height={mio[3] - mio[1]} fill={PALETTE.payeRed} stroke={PALETTE.graphite} strokeWidth={3} />
      )}
    </svg>
  )
}

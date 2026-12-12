// Geometría de los lotes en coordenadas geográficas — a partir del plano y la calibración
// del proyecto (ver lib/proyectos/tipos.ts).
import type { Forma, Lot, Proyecto } from '@/lib/proyectos/tipos'
import type { LotStatus } from '@/lib/data'
import { contorno, svgToLngLat } from '@/lib/geo/calibration'

export function rectToPolygon(p: Proyecto, f: Forma): [number, number][] {
  return contorno(f).map(([x, y]) => svgToLngLat(p.calibracion, x, y))
}

// Promedio de vértices: en un rectángulo es el centro exacto; en los cuadriláteros de un
// loteo cae dentro del lote, que es todo lo que hace falta para etiquetas y encuadres.
export function centroid(p: Proyecto, f: Forma): [number, number] {
  const pts = contorno(f)
  const x = pts.reduce((a, [px]) => a + px, 0) / pts.length
  const y = pts.reduce((a, [, py]) => a + py, 0) / pts.length
  return svgToLngLat(p.calibracion, x, y)
}

export function rectForLot(p: Proyecto, lotId: string): Forma | undefined {
  return p.plano.lotes[lotId]
}

export type LotFeature = {
  id: string
  block: number
  lot: number
  etiqueta?: string
  dims: string
  sqm: number
  status: LotStatus
  price?: number
  polygon: [number, number][]
  position: [number, number]
}

export function buildFeatures(p: Proyecto, lots: Lot[]): LotFeature[] {
  return lots
    .map((l) => {
      const rect = p.plano.lotes[l.id]
      if (!rect) return null
      return {
        id: l.id,
        block: l.block,
        lot: l.lot,
        etiqueta: l.etiqueta,
        dims: l.dims,
        sqm: l.sqm,
        status: l.status,
        price: l.price,
        polygon: rectToPolygon(p, rect),
        position: centroid(p, rect),
      } as LotFeature
    })
    .filter(Boolean) as LotFeature[]
}

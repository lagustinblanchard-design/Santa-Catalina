// Geometría de los lotes en coordenadas geográficas — a partir del plano y la calibración
// del proyecto (ver lib/proyectos/tipos.ts).
import type { Lot, Proyecto, Rect } from '@/lib/proyectos/tipos'
import type { LotStatus } from '@/lib/data'
import { svgToLngLat } from '@/lib/geo/calibration'

export function rectToPolygon(p: Proyecto, c: Rect): [number, number][] {
  const [x0, y0, x1, y1] = c
  const cal = p.calibracion
  return [svgToLngLat(cal, x0, y0), svgToLngLat(cal, x1, y0), svgToLngLat(cal, x1, y1), svgToLngLat(cal, x0, y1)]
}

export function centroid(p: Proyecto, c: Rect): [number, number] {
  return svgToLngLat(p.calibracion, (c[0] + c[2]) / 2, (c[1] + c[3]) / 2)
}

export function rectForLot(p: Proyecto, lotId: string): Rect | undefined {
  return p.plano.lotes[lotId]
}

export type LotFeature = {
  id: string
  block: number
  lot: number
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

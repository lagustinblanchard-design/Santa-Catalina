import type { LotStatus, LotSize } from './data'
import type { Lot, Proyecto } from './proyectos/tipos'
import { fetchLotStatuses } from './sheets'
import { fetchLotStatusesCrm } from './crm'

export type { Lot }

/** Arma los lotes de un proyecto a partir de [medida, estado] por manzana, en orden de lote. */
export function construirLotes(
  manzanas: Record<number, [string, LotStatus][]>,
  precioPorMedida: Record<string, number>,
): Lot[] {
  return Object.entries(manzanas).flatMap(([blockStr, defs]) => {
    const block = Number(blockStr)
    return defs.map(([d, status], i) => {
      const [w, h] = d.split('x').map(Number)
      return {
        id: `M${block}-L${i + 1}`,
        block,
        lot: i + 1,
        dims: d.replace('x', '×'),
        sqm: Math.round(w * h),
        status,
        price: status === 'DISPONIBLE' ? precioPorMedida[d] : undefined,
      }
    })
  })
}

export function applyStatuses(proyecto: Proyecto, overrides: Record<string, LotStatus>): Lot[] {
  return proyecto.lotesRespaldo.map(lot => {
    const status = overrides[lot.id] ?? lot.status
    const price = status === 'DISPONIBLE' ? proyecto.precioPorMedida[lot.dims.replace('×', 'x')] : undefined
    return { ...lot, status, price }
  })
}

/** Lotes del proyecto con la disponibilidad en vivo (planilla o CRM; respaldo si no responde). */
export async function getLotes(proyecto: Proyecto): Promise<Lot[]> {
  const d = proyecto.disponibilidad
  try {
    return applyStatuses(proyecto, d.fuente === 'crm' ? await fetchLotStatusesCrm(d.slug) : await fetchLotStatuses(proyecto))
  } catch {
    return proyecto.lotesRespaldo // fuente no disponible — usa el último relevamiento
  }
}

export function countByStatus(lots: Lot[]) {
  return lots.reduce((acc, l) => {
    acc[l.status] = (acc[l.status] ?? 0) + 1
    return acc
  }, {} as Record<LotStatus, number>)
}

// Lotes DISPONIBLES por medida, en vivo desde la planilla DISPONIBILIDAD DE LOTES. La tabla de
// 36 cuotas y la calculadora muestran esto en vez de un texto fijo: antes decía "12×26: 1 lote
// disponible" escrito a mano cuando ya no quedaba ninguno.
export function availableBySize(lots: Lot[]): Partial<Record<LotSize, number>> {
  const out: Partial<Record<LotSize, number>> = {}
  for (const l of lots) {
    if (l.status !== 'DISPONIBLE') continue
    const k = l.dims.replace('×', 'x') as LotSize
    out[k] = (out[k] ?? 0) + 1
  }
  return out
}

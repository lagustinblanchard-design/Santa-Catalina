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

// Un lote sin dato de la planilla o del CRM se muestra como "Consultar", nunca con el estado del
// respaldo: ese archivo es de septiembre y ofrecía lotes que ya podían estar vendidos.
export function applyStatuses(proyecto: Proyecto, overrides: Record<string, LotStatus>): Lot[] {
  return proyecto.lotesRespaldo.map(lot => {
    const status = overrides[lot.id] ?? (lot.status === 'NO_COMERCIALIZABLE' ? lot.status : 'CONSULTAR')
    const price = status === 'DISPONIBLE' ? proyecto.precioPorMedida[lot.dims.replace('×', 'x')] : undefined
    return { ...lot, status, price }
  })
}

/** Lotes del proyecto con su disponibilidad. `enVivo`: todos los datos son frescos (ver lib/sheets.ts). */
export async function getLotesConFrescura(proyecto: Proyecto): Promise<{ lots: Lot[]; enVivo: boolean }> {
  const d = proyecto.disponibilidad
  try {
    const { estados, enVivo } = d.fuente === 'crm'
      ? { estados: await fetchLotStatusesCrm(d.slug), enVivo: true }
      : await fetchLotStatuses(proyecto)
    return { lots: applyStatuses(proyecto, estados), enVivo }
  } catch {
    return { lots: applyStatuses(proyecto, {}), enVivo: false } // fuente no disponible
  }
}

export async function getLotes(proyecto: Proyecto): Promise<Lot[]> {
  return (await getLotesConFrescura(proyecto)).lots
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
// null = no quedó ninguno confirmado pero hay lotes de esa medida sin dato: no se puede decir "Sin unidades".
export function availableBySize(lots: Lot[]): Partial<Record<LotSize, number | null>> {
  const out: Partial<Record<LotSize, number | null>> = {}
  for (const l of lots) {
    const k = l.dims.replace('×', 'x') as LotSize
    if (l.status === 'DISPONIBLE') out[k] = (out[k] ?? 0) + 1
    else if (l.status === 'CONSULTAR') out[k] ??= null
  }
  return out
}

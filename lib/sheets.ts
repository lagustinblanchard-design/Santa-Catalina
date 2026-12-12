import type { LotStatus } from './data'
import type { Proyecto } from './proyectos/tipos'
import { checkCrmHealth } from './crm'

function mapStatus(raw: string, note: string): LotStatus {
  const s = raw.toUpperCase().trim()
  if (s.includes('FIDEICOMISO')) return 'FIDEICOMISO'
  if (s.includes('NO COMERCIALIZABLE')) return 'NO_COMERCIALIZABLE'
  if (s === 'RESERVADO') return 'RESERVADO'
  // "DISPONIBLE - ROSS" (M7-L21, M14-L19): disponible, con el nombre del inversor
  // agregado a mano en la celda. Antes la comparación era exacta (=== 'DISPONIBLE') y
  // cualquier texto extra caía abajo como VENDIDO. "NO DISPONIBLE" no entra acá: no
  // empieza con DISPONIBLE, y sigue yendo a VENDIDO a propósito (ver más abajo).
  if (s === 'DISPONIBLE' || s.startsWith('DISPONIBLE ')) return 'DISPONIBLE'
  // "VENDIDO" con nota "TERCEROS" = vendido fuera del canal de comercialización
  // (acuerdo privado), mismo tratamiento que FIDEICOMISO — no un vendido normal.
  if (s === 'VENDIDO' && note.toUpperCase().includes('TERCEROS')) return 'FIDEICOMISO'
  return 'VENDIDO' // VENDIDO, NO DISPONIBLE, desconocido
}

function parseCSV(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let inQuotes = false

  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (inQuotes) {
      if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++ }
      else if (ch === '"') { inQuotes = false }
      else { cell += ch }
    } else {
      if (ch === '"') { inQuotes = true }
      else if (ch === ',') { row.push(cell); cell = '' }
      else if (ch === '\n') { row.push(cell); rows.push(row); row = []; cell = '' }
      else if (ch !== '\r') { cell += ch }
    }
  }
  if (row.length || cell) { row.push(cell); rows.push(row) }
  return rows
}

// Valores de estado que el mapeo de arriba conoce de verdad. Cualquier otro texto cae
// a VENDIDO por defecto (lo más seguro: nunca ofrecer algo que quizás no está libre),
// pero ese default es justo lo que escondió "DISPONIBLE - ROSS" — por eso el chequeo
// diario avisa de los valores que no reconoce en vez de dejarlos pasar en silencio.
function isRecognizedStatus(raw: string): boolean {
  const s = raw.toUpperCase().trim()
  return (
    s === 'VENDIDO' || s === 'RESERVADO' || s === 'NO DISPONIBLE' ||
    s === 'DISPONIBLE' || s.startsWith('DISPONIBLE ') ||
    s.includes('FIDEICOMISO') || s.includes('NO COMERCIALIZABLE')
  )
}

type SheetRow = { lot: number; raw: string; note: string }

async function fetchManzanaRows(sheetId: string, mz: number): Promise<SheetRow[]> {
  const url = `https://docs.google.com/spreadsheets/d/${sheetId}/gviz/tq?tqx=out:csv&sheet=MZ+${mz}`
  let res: Response
  try {
    // Timeout corto: si Sheets se cuelga para esta manzana, no debe trabar la página
    // entera — se resuelve como [] y esa manzana cae al dato hardcodeado de fallback.
    res = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(6000) })
  } catch {
    return []
  }
  if (!res.ok) return []

  const rows: SheetRow[] = []
  for (const row of parseCSV(await res.text())) {
    const c10 = row[10] ?? ''
    const c12 = (row[12] ?? '').trim()
    const c13 = row[13] ?? ''
    const lotMatch = c10.match(/LOTE\s+(\d+)/i)
    if (lotMatch && c12) rows.push({ lot: parseInt(lotMatch[1]), raw: c12, note: c13 })
  }
  return rows
}

async function fetchManzana(sheetId: string, mz: number): Promise<Record<string, LotStatus>> {
  const statuses: Record<string, LotStatus> = {}
  for (const r of await fetchManzanaRows(sheetId, mz)) statuses[`M${mz}-L${r.lot}`] = mapStatus(r.raw, r.note)
  return statuses
}

export async function fetchLotStatuses(proyecto: Proyecto): Promise<Record<string, LotStatus>> {
  if (proyecto.disponibilidad.fuente !== 'planilla') throw new Error(`${proyecto.nombre} no usa planilla`)
  const { sheetId, manzanas } = proyecto.disponibilidad
  const results = await Promise.all(manzanas.map((mz) => fetchManzana(sheetId, mz)))
  return Object.assign({}, ...results)
}

// ---------- Chequeo de salud (usado por el cron diario, ver app/api/cron/check-lot-sync) ----------
// fetchLotStatuses() no distingue "esta manzana no tiene lotes hoy" de "el fetch/parseo
// falló para esta manzana" — ambos casos devuelven {} y la manzana cae al fallback
// de respaldo del proyecto en silencio. Este chequeo existe para que ESO deje de ser
// silencioso: si algún día el Sheet cambia de formato o Google tiene una caída, alguien
// se entera por mail en vez de que un cliente vea disponibilidad vieja.
export type SheetHealthReport = {
  ok: boolean
  proyecto: string
  expectedTotal: number
  totalLots: number
  perBlock: Record<number, number>
  emptyBlocks: number[]
  /** Lotes cuyo estado en el Excel no se reconoce (se muestran como VENDIDO). */
  unrecognized: { id: string; value: string }[]
  checkedAt: string
}

export async function checkSheetHealth(proyecto: Proyecto): Promise<SheetHealthReport> {
  const d = proyecto.disponibilidad
  if (d.fuente === 'crm') {
    const { totalLots, unrecognized, faltantes } = await checkCrmHealth({ ...proyecto, disponibilidad: d })
    const todos = [...unrecognized, ...faltantes.map((id) => ({ id, value: 'no está en el CRM' }))]
    return {
      ok: totalLots === d.totalLotes && todos.length === 0,
      proyecto: proyecto.nombre,
      expectedTotal: d.totalLotes,
      totalLots,
      perBlock: {},
      emptyBlocks: [],
      unrecognized: todos,
      checkedAt: new Date().toISOString(),
    }
  }
  const { sheetId, manzanas, totalLotes } = d
  const perBlock: Record<number, number> = {}
  const emptyBlocks: number[] = []
  const unrecognized: { id: string; value: string }[] = []

  await Promise.all(
    manzanas.map(async (mz) => {
      const rows = await fetchManzanaRows(sheetId, mz)
      perBlock[mz] = rows.length
      if (rows.length === 0) emptyBlocks.push(mz)
      for (const r of rows) if (!isRecognizedStatus(r.raw)) unrecognized.push({ id: `M${mz}-L${r.lot}`, value: r.raw })
    })
  )

  const totalLots = Object.values(perBlock).reduce((a, b) => a + b, 0)

  return {
    ok: emptyBlocks.length === 0 && totalLots === totalLotes && unrecognized.length === 0,
    proyecto: proyecto.nombre,
    expectedTotal: totalLotes,
    totalLots,
    perBlock,
    emptyBlocks,
    unrecognized,
    checkedAt: new Date().toISOString(),
  }
}

import { unstable_cache } from 'next/cache'
import type { LotStatus } from './data'
import type { Proyecto } from './proyectos/tipos'
import { checkCrmHealth } from './crm'

// La celda empieza con DISPONIBLE pero el resto la contradice o la condiciona ("DISPONIBLE -
// VENDIDO 12/12", "DISPONIBLE (reservado…)", "DISPONIBLE HASTA EL 20/12"): no se ofrece.
const CONTRADICE_DISPONIBLE = /VENDID|RESERV|SEÑA|SENA|CEDID|CESI[OÓ]N|BLOQUEAD|HASTA|\bNO\b/

function esDisponibleDudoso(s: string): boolean {
  return s.startsWith('DISPONIBLE') && CONTRADICE_DISPONIBLE.test(s)
}

function mapStatus(raw: string, note: string): LotStatus {
  const s = raw.toUpperCase().trim()
  if (s.includes('FIDEICOMISO')) return 'FIDEICOMISO'
  if (s.includes('NO COMERCIALIZABLE')) return 'NO_COMERCIALIZABLE'
  if (s === 'RESERVADO') return 'RESERVADO'
  if (esDisponibleDudoso(s)) return 'CONSULTAR'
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
  if (esDisponibleDudoso(s)) return false
  return (
    s === 'VENDIDO' || s === 'RESERVADO' || s === 'NO DISPONIBLE' ||
    s === 'DISPONIBLE' || s.startsWith('DISPONIBLE ') ||
    s.includes('FIDEICOMISO') || s.includes('NO COMERCIALIZABLE')
  )
}

type SheetRow = { lot: number; raw: string; note: string }

/** Una lectura de la hoja de una manzana, con la hora en que se hizo. */
type Lectura = { filas: SheetRow[]; leidoEn: number }

// Cada cuánto se vuelve a leer la planilla: las visitas de ese minuto comparten la lectura
// (antes cada visita hacía 14 pedidos a Google).
const REVALIDAR_S = 60
// Hasta esta edad la lectura cuenta como "en vivo".
const FRESCA_MS = 2 * 60_000
// Si la planilla no responde se usa la última lectura buena, pero no para siempre: pasado un
// día los lotes se muestran como "Consultar" (el chequeo diario ya tuvo que haber avisado).
const VENCE_MS = 24 * 60 * 60_000
// Después de una falla no se insiste por un rato: ni cada visita espera, ni se agrava un 429.
const PAUSA_TRAS_FALLA_MS = 15_000

/** Lee la hoja de una manzana. Lanza si Google no responde o si lo que llega no trae lotes. */
async function pedirManzana(sheetId: string, mz: number): Promise<Lectura> {
  const url = `https://docs.google.com/spreadsheets/d/${sheetId}/gviz/tq?tqx=out:csv&sheet=MZ+${mz}`
  // Timeout corto: si Sheets se cuelga para esta manzana, no debe trabar la página entera.
  const res = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(6000) })
  if (!res.ok) throw new Error(`Google respondió ${res.status} para MZ ${mz}`)

  const filas: SheetRow[] = []
  for (const row of parseCSV(await res.text())) {
    const c10 = row[10] ?? ''
    const c12 = (row[12] ?? '').trim()
    const c13 = row[13] ?? ''
    const lotMatch = c10.match(/LOTE\s+(\d+)/i)
    if (lotMatch && c12) filas.push({ lot: parseInt(lotMatch[1]), raw: c12, note: c13 })
  }
  // P. ej. la página de login de Google con código 200, si la planilla deja de ser pública.
  if (filas.length === 0) throw new Error(`MZ ${mz}: la respuesta no trae lotes`)
  return { filas, leidoEn: Date.now() }
}

const enCurso = new Map<string, Promise<Lectura>>()
const ultimaFalla = new Map<string, number>()

/** pedirManzana, compartiendo el pedido entre visitas simultáneas y con pausa tras una falla. */
async function leerManzana(sheetId: string, mz: number): Promise<Lectura> {
  const clave = `${sheetId}/${mz}`
  const yaPedida = enCurso.get(clave)
  if (yaPedida) return yaPedida
  if (Date.now() - (ultimaFalla.get(clave) ?? 0) < PAUSA_TRAS_FALLA_MS) {
    throw new Error(`MZ ${mz}: en pausa tras una falla reciente`)
  }
  const pedido = pedirManzana(sheetId, mz)
    .catch((err) => { ultimaFalla.set(clave, Date.now()); throw err })
    .finally(() => enCurso.delete(clave))
  enCurso.set(clave, pedido)
  return pedido
}

/** Última lectura buena de una manzana; null si no hay ninguna que sirva. */
async function ultimaLectura(sheetId: string, mz: number): Promise<Lectura | null> {
  let lectura: Lectura
  try {
    // Si la lectura guardada pasó el minuto, Next la entrega igual y la renueva por detrás; si
    // la renovación falla, conserva la vieja. Sólo lanza si no había nada guardado.
    lectura = await unstable_cache(leerManzana, ['planilla-manzana'], { revalidate: REVALIDAR_S })(sheetId, mz)
  } catch {
    return null
  }
  if (Date.now() - lectura.leidoEn <= FRESCA_MS) return lectura
  // Guardada hace rato (p. ej. la primera visita de la mañana): esperar un dato nuevo.
  try {
    return await leerManzana(sheetId, mz)
  } catch {
    return Date.now() - lectura.leidoEn <= VENCE_MS ? lectura : null
  }
}

function estadosDeManzana(mz: number, filas: SheetRow[]): Record<string, LotStatus> {
  const estados: Record<string, LotStatus> = {}
  for (const f of filas) {
    const id = `M${mz}-L${f.lot}`
    const estado = mapStatus(f.raw, f.note)
    // Mismo número dos veces con estados distintos: no se sabe cuál vale, no se ofrece.
    estados[id] = id in estados && estados[id] !== estado ? 'CONSULTAR' : estado
  }
  return estados
}

/**
 * Estado de cada lote según la planilla. Los lotes sin dato NO vienen (los completa
 * applyStatuses como "Consultar"). `enVivo` es true sólo si todas las manzanas están frescas.
 */
export async function fetchLotStatuses(
  proyecto: Proyecto,
): Promise<{ estados: Record<string, LotStatus>; enVivo: boolean }> {
  if (proyecto.disponibilidad.fuente !== 'planilla') throw new Error(`${proyecto.nombre} no usa planilla`)
  const { sheetId, manzanas } = proyecto.disponibilidad
  const lecturas = await Promise.all(manzanas.map((mz) => ultimaLectura(sheetId, mz)))
  return {
    estados: Object.assign({}, ...lecturas.map((l, i) => (l ? estadosDeManzana(manzanas[i], l.filas) : {}))),
    enVivo: lecturas.every((l) => l !== null && Date.now() - l.leidoEn <= FRESCA_MS),
  }
}

// ---------- Chequeo de salud (usado por el cron diario, ver app/api/cron/check-lot-sync) ----------
// Si una manzana no se puede leer, el sitio sigue con la última lectura buena o muestra
// "Consultar", sin avisar. Este chequeo existe para que ESO deje de ser silencioso: si algún
// día el Sheet cambia de formato o Google tiene una caída, alguien se entera por mail. Lee la
// planilla directo, sin caché, y compara lote por lote contra el plano: contar filas no
// alcanza (un "LOTE 2" repetido y un "LOTE 3" faltante dan el mismo total).
export type SheetHealthReport = {
  ok: boolean
  proyecto: string
  expectedTotal: number
  totalLots: number
  perBlock: Record<number, number>
  emptyBlocks: number[]
  /** Lotes cuyo estado en el Excel no se reconoce (se muestran como VENDIDO o Consultar). */
  unrecognized: { id: string; value: string }[]
  /** Lotes del plano que no están en su hoja (o tienen el estado vacío), sin contar emptyBlocks. */
  faltantes: string[]
  /** Lotes que aparecen más de una vez en su hoja. */
  repetidos: string[]
  /** Lotes que están en la planilla y no existen en el plano. */
  sobrantes: string[]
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
      faltantes: [],
      repetidos: [],
      sobrantes: [],
      checkedAt: new Date().toISOString(),
    }
  }
  const { sheetId, manzanas, totalLotes } = d
  const perBlock: Record<number, number> = {}
  const emptyBlocks: number[] = []
  const unrecognized: { id: string; value: string }[] = []
  const ids: string[] = []

  await Promise.all(
    manzanas.map(async (mz) => {
      const rows = await pedirManzana(sheetId, mz).then((l) => l.filas, () => [])
      perBlock[mz] = rows.length
      if (rows.length === 0) emptyBlocks.push(mz)
      for (const r of rows) ids.push(`M${mz}-L${r.lot}`)
      for (const r of rows) if (!isRecognizedStatus(r.raw)) unrecognized.push({ id: `M${mz}-L${r.lot}`, value: r.raw })
    })
  )

  const totalLots = Object.values(perBlock).reduce((a, b) => a + b, 0)
  const enPlanilla = new Set(ids)
  const enPlano = new Set(proyecto.lotesRespaldo.map((l) => l.id))
  const faltantes = proyecto.lotesRespaldo
    .filter((l) => !enPlanilla.has(l.id) && !emptyBlocks.includes(l.block))
    .map((l) => l.id)
  const repetidos = [...new Set(ids.filter((id, i) => ids.indexOf(id) !== i))]
  const sobrantes = [...enPlanilla].filter((id) => !enPlano.has(id))

  return {
    ok:
      emptyBlocks.length === 0 && totalLots === totalLotes && unrecognized.length === 0 &&
      faltantes.length === 0 && repetidos.length === 0 && sobrantes.length === 0,
    proyecto: proyecto.nombre,
    expectedTotal: totalLotes,
    totalLots,
    perBlock,
    emptyBlocks,
    unrecognized,
    faltantes,
    repetidos,
    sobrantes,
    checkedAt: new Date().toISOString(),
  }
}

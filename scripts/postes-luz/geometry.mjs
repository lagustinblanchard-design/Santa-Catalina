// Enumeración de tramos de calle (cortas/largas) y posiciones de poste, en coordenadas
// del plano (unidades PDF, 2.4 u/m — ver lib/plano.ts).

const COLS = [
  [154, 298], [346, 490], [538, 682], [730, 880],
]
const ROWS = [
  [265, 603], [651, 988], [1037, 1374],
]
const ROW_GAPS = [[603, 651], [988, 1037], [1374, 1398], [1590, 1640]]
const COL_GAPS = [[298, 346], [490, 538], [682, 730]]
const RESERVE_BAND = [1398, 1590]
const BOTTOM_BAND = [1640, 1785]

const OFFSET_M = 10 // desplazamiento del poste respecto al eje del corredor, hacia el cordón (m)
const PX_PER_M = 2.4
const OFFSET_U = OFFSET_M * PX_PER_M // en unidades de plano

function lerp(a, b, t) { return a + (b - a) * t }

// tramo corta: horizontal, en un rowGap, cruzando el ancho de UNA columna (60m).
function cortaSegment(colRange, gapRange) {
  const yEdge = gapRange[0] // cordón norte del corredor (lado del bloque superior)
  const y = yEdge // postes sobre esa línea de cordón (offset ya es "hacia adentro" del corredor: 0, se ignora extra offset vertical fino aquí)
  return {
    type: 'corta',
    x0: colRange[0], x1: colRange[1], y,
    postFractions: [0, 0.5, 1],
  }
}

// tramo larga: vertical, en un colGap, cruzando el alto de UNA fila (140m) o banda atípica.
function largaSegment(gapRange, rowRange, atypical = false) {
  const xEdge = gapRange[0] // cordón oeste del corredor
  const x = xEdge
  return {
    type: 'larga',
    y0: rowRange[0], y1: rowRange[1], x,
    postFractions: [0, 0.2, 0.4, 0.6, 0.8, 1],
    atypical,
  }
}

export function enumerateSegments() {
  const segments = []

  // 16 cortas: 4 rowGaps x 4 columnas
  for (const gap of ROW_GAPS) {
    for (const col of COLS) {
      segments.push(cortaSegment(col, gap))
    }
  }

  // 9 largas normales: 3 colGaps x 3 filas
  for (const gap of COL_GAPS) {
    for (const row of ROWS) {
      segments.push(largaSegment(gap, row, false))
    }
  }

  // 2 largas atípicas: solo el corredor central (x=514) atraviesa la banda de reservas
  // y la banda Mz11/Mz4 (los corredores x=322/706 no existen ahí).
  const centralGap = COL_GAPS[1] // [490,538]
  segments.push(largaSegment(centralGap, RESERVE_BAND, true))
  segments.push(largaSegment(centralGap, BOTTOM_BAND, true))

  return segments
}

// Devuelve [{x,y,segType,atypical}] — posiciones de poste en coordenadas de plano.
export function enumeratePostPositions() {
  const posts = []
  for (const seg of enumerateSegments()) {
    if (seg.type === 'corta') {
      for (const t of seg.postFractions) {
        posts.push({ x: lerp(seg.x0, seg.x1, t), y: seg.y, segType: 'corta' })
      }
    } else {
      for (const t of seg.postFractions) {
        posts.push({ x: seg.x, y: lerp(seg.y0, seg.y1, t), segType: 'larga', atypical: seg.atypical })
      }
    }
  }
  return posts
}

export const PLAN_CORNERS = [
  [154, 265], // SW
  [880, 265], // NW
  [880, 1785], // NE
  [154, 1785], // SE
]

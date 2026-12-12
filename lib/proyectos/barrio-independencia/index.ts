// Barrio Independencia (Payé Desarrollos) — 2 manzanas, 37 lotes. Todavía sin precios.
import type { Forma, Lot, Proyecto, Punto } from '../tipos'
import GEO from './geometria.json'

// El plano numera 1–29 (manzana oeste) y I–VIII (manzana este); la web y el CRM usan
// M1-L<n> / M2-L<n> (ref_externa de cada lote en el CRM) y muestran el número del plano.
const ROMANOS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII']

function idDe(etiqueta: string): { id: string; block: number; lot: number } {
  const n = /^\d+$/.test(etiqueta) ? Number(etiqueta) : ROMANOS.indexOf(etiqueta) + 1
  const block = /^\d+$/.test(etiqueta) ? 1 : 2
  return { id: `M${block}-L${n}`, block, lot: n }
}

function area(p: Punto[]): number {
  let s = 0
  for (let i = 0; i < p.length; i++) {
    const [x1, y1] = p[i], [x2, y2] = p[(i + 1) % p.length]
    s += x1 * y2 - x2 * y1
  }
  return Math.abs(s) / 2
}

// Frente × fondo aproximado de un cuadrilátero: lado más corto × promedio de los dos lados
// opuestos más largos (los lotes no son rectángulos perfectos).
function medidas(p: Punto[]): string {
  const lados = p.map((a, i) => Math.hypot(p[(i + 1) % p.length][0] - a[0], p[(i + 1) % p.length][1] - a[1]))
  const i = lados.indexOf(Math.min(...lados))
  const frente = (lados[i] + lados[(i + 2) % 4]) / 2
  const fondo = (lados[(i + 1) % 4] + lados[(i + 3) % 4]) / 2
  const f = (v: number) => String(Math.round(v * 10) / 10).replace('.', ',')
  return `${f(frente)}×${f(fondo)}`
}

const lotes: Record<string, Forma> = {}
const respaldo: Lot[] = []
for (const [etiqueta, poly] of Object.entries(GEO.lotes as unknown as Record<string, Punto[]>)) {
  const { id, block, lot } = idDe(etiqueta)
  lotes[id] = poly
  // Sin relevamiento propio: si el CRM no responde, o no trae un lote, ese lote se muestra
  // como no comercializable. Nunca ofrecer como disponible algo que el CRM no confirmó.
  respaldo.push({ id, block, lot, etiqueta, dims: medidas(poly), sqm: Math.round(area(poly)), status: 'NO_COMERCIALIZABLE' })
}
respaldo.sort((a, b) => a.block - b.block || a.lot - b.lot)

export const BARRIO_INDEPENDENCIA: Proyecto = {
  slug: 'barrio-independencia',
  nombre: 'Barrio Independencia',
  marca: 'Barrio Independencia',
  ciudad: 'Corrientes',
  centro: { lat: -27.507212, lng: -58.829438 },

  // Estado de cada lote: lo cargan los agentes en el CRM y lo confirma administración.
  disponibilidad: { fuente: 'crm', slug: 'barrio-independencia', totalLotes: 37 },

  plano: {
    // De scripts/plano-dwg/extraer.py sobre el DWG del agrimensor (opción 2, 13/04/2026 —
    // no es la versión final). Metros, origen arriba a la izquierda, Y hacia abajo.
    lotes,
    letraManzana: { 1: 'Oeste', 2: 'Este' },
    reservas: [],
    calles: [
      { nombre: 'Calle Los Charrúas', x: 85, y: 5, angulo: -6.8 },
      { nombre: 'Calle Osvaldo Meabe', x: 110, y: 104, angulo: -7 },
      { nombre: 'Calle Próspero Santillán', x: 6, y: 68, angulo: 70.6 },
      { nombre: 'Calle Cura Brochero', x: 167, y: 47, angulo: 83.4 },
    ],
  },

  // Ajuste por mínimos cuadrados sobre 8 pins de Google Maps (las 4 esquinas de cada manzana,
  // dic. 2026). Residuo ≤ 3,5 m. Escala 0,958 en vez de 1: el plano mide 200 m sobre Los
  // Charrúas y Google 194 m (la manzana este coincide; la oeste es ~10 m más angosta en el
  // terreno). Pendiente de confirmar con el agrimensor — si confirma el plano, recalibrar.
  calibracion: {
    refSvg: [0, 23.81], // esquina Santillán (C. Yuan) y Los Charrúas
    refLngLat: [-58.8305103, -27.5069464],
    a: 0.95847166,
    b: -0.0092017,
  },

  precioPorMedida: {},
  lotesRespaldo: respaldo,
}

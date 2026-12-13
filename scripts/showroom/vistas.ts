// Uso (desde la raíz): JITI_ALIAS='{"@":"<raíz del repo>"}' npx jiti scripts/showroom/vistas.ts <salida-completa.json> components/showroom/vistas.json
// Cámaras del showroom de cada loteo (3 ángulos) y proyección de cada lote a píxeles de la
// imagen. La salida completa (con la cámara) sirve para capturar la imagen satelital de cada
// ángulo, que después Higgsfield convierte en render; el JSON del componente lleva sólo los
// trazados, así que el render y los lotes dibujados encima coinciden.
import { writeFileSync } from 'node:fs'
import { WebMercatorViewport } from '@math.gl/web-mercator'
import { PROYECTOS } from '@/lib/proyectos'
import { buildFeatures, rectToPolygon } from '@/components/lot-scene/geometry'

const CSS = [1422, 800] as const
const PX = [1920, 1080] as const
const PITCH = 52
// Ángulo de cada vista: desde dónde se mira el loteo.
const RUMBOS = [-12, 75, 190]
// Fracción de la imagen que ocupa el loteo (lo que falta es el barrio alrededor).
const OCUPA = 0.55

const completa: Record<string, unknown> = {}
const componente: Record<string, unknown> = {}

for (const p of PROYECTOS) {
  const lotes = buildFeatures(p, p.lotesRespaldo)
  const todos = lotes.flatMap((l) => l.polygon)
  const centro: [number, number] = [
    todos.reduce((s, c) => s + c[0], 0) / todos.length,
    todos.reduce((s, c) => s + c[1], 0) / todos.length,
  ]
  const vistas = RUMBOS.map((bearing, i) => {
    // Zoom tal que el loteo ocupe OCUPA del ancho y del alto de la imagen.
    let zoom = 17
    for (let k = 0; k < 6; k++) {
      const vp = new WebMercatorViewport({ width: CSS[0], height: CSS[1], longitude: centro[0], latitude: centro[1], zoom, pitch: PITCH, bearing })
      const xy = todos.map((c) => vp.project(c))
      const w = Math.max(...xy.map((v) => v[0])) - Math.min(...xy.map((v) => v[0]))
      const h = Math.max(...xy.map((v) => v[1])) - Math.min(...xy.map((v) => v[1]))
      zoom += Math.log2(Math.min((CSS[0] * OCUPA) / w, (CSS[1] * OCUPA) / h))
    }
    zoom = Math.round(Math.min(zoom, 18) * 100) / 100
    const vista = { longitude: centro[0], latitude: centro[1], zoom, pitch: PITCH, bearing }
    const vp = new WebMercatorViewport({ width: CSS[0], height: CSS[1], ...vista })
    const k = PX[0] / CSS[0]
    const px = (c: [number, number]) => vp.project(c).map((v: number) => Math.round(v * k * 10) / 10).join(' ')
    const camino = (poly: [number, number][]) => 'M' + poly.map(px).join('L') + 'Z'
    return {
      id: `v${i + 1}`,
      vista,
      lotes: Object.fromEntries(lotes.map((l) => [l.id, camino(l.polygon)])),
      reservas: p.plano.reservas.map((r) => camino(rectToPolygon(p, r.coords))),
    }
  })
  completa[p.slug] = { css: CSS, ancho: PX[0], alto: PX[1], vistas }
  componente[p.slug] = { ancho: PX[0], alto: PX[1], vistas: vistas.map(({ vista: _, ...v }) => v) }
  console.log(p.slug, vistas.map((v) => v.vista.zoom))
}

writeFileSync(process.argv[2], JSON.stringify(completa))
writeFileSync(process.argv[3], JSON.stringify(componente))

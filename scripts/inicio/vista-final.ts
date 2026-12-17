// Uso (desde la raíz): JITI_ALIAS='{"@":"<raíz del repo>"}' npx jiti scripts/inicio/vista-final.ts <salida.json>
// La salida completa (con la cámara de cada formato) alimenta capturar las imágenes y
// cercanias.ts; components/hub/vista-inicio.json es esa salida sin las cámaras.
// Encuadre de la vista final del inicio (igual que vistaDeArriba del componente) y proyección
// de loteos y marcas a píxeles de la imagen. Salida: vista-final.json (aquí) y el JSON que usa
// el componente.
import { writeFileSync } from 'node:fs'
import { WebMercatorViewport } from '@math.gl/web-mercator'
import { PROYECTOS } from '@/lib/proyectos'
import { buildFeatures } from '@/components/lot-scene/geometry'

// Tamaño CSS de la imagen cubriendo una pantalla típica, el recorte a cada lado y la
// salida en píxeles.
const FORMATOS = {
  escritorio: { css: [1422, 800], recorte: 71, abajo: 170, px: [1920, 1080] },
  celular: { css: [475, 844], recorte: 42, abajo: 230, px: [1080, 1920] },
} as const

// Puntos de la ciudad que también entran en el encuadre (Centro, Puente, UNNE), para que la
// imagen muestre Corrientes entera y haya lugar para proyectos nuevos sin rehacerla.
const CIUDAD: [number, number][] = [[-58.83951, -27.46333], [-58.85227, -27.47485], [-58.78301, -27.47048]]

const salida: Record<string, unknown> = {}
for (const [nombre, f] of Object.entries(FORMATOS)) {
  const [w, h] = f.css
  const lngs = [...PROYECTOS.map((p) => p.centro.lng), ...CIUDAD.map((c) => c[0])]
  const lats = [...PROYECTOS.map((p) => p.centro.lat), ...CIUDAD.map((c) => c[1])]
  const m = 0.004
  const fit = new WebMercatorViewport({ width: w, height: h }).fitBounds(
    [[Math.min(...lngs) - m, Math.min(...lats) - m], [Math.max(...lngs) + m, Math.max(...lats) + m]],
    { padding: { top: 110, bottom: f.abajo, left: 40 + f.recorte, right: 40 + f.recorte } },
  )
  const vista = { longitude: fit.longitude, latitude: fit.latitude, zoom: Math.min(fit.zoom, 15), pitch: 35, bearing: -12 }
  const vp = new WebMercatorViewport({ width: w, height: h, ...vista })
  const k = f.px[0] / w
  const px = ([lng, lat]: [number, number]) => { const [x, y] = vp.project([lng, lat]); return [Math.round(x * k * 10) / 10, Math.round(y * k * 10) / 10] }
  salida[nombre] = {
    vista, css: f.css, ancho: f.px[0], alto: f.px[1],
    proyectos: PROYECTOS.map((p) => ({
      slug: p.slug,
      marca: px([p.centro.lng, p.centro.lat]),
      lotes: buildFeatures(p, p.lotesRespaldo).map((l) => 'M' + l.polygon.map((c) => px(c).join(' ')).join('L') + 'Z').join(''),
    })),
  }
}
writeFileSync(process.argv[2], JSON.stringify(salida))
console.log(JSON.stringify(Object.fromEntries(Object.entries(salida).map(([n, s]: [string, any]) => [n, { vista: s.vista, marcas: s.proyectos.map((p: any) => p.marca) }])), null, 1))

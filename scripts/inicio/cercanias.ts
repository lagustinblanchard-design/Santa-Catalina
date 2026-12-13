// Uso (desde la raíz): JITI_ALIAS='{"@":"<raíz del repo>"}' npx jiti scripts/inicio/cercanias.ts <vista-final.json> components/hub/cercanias.json
// Lugares cercanos a los loteos: ruta en auto (OSRM) desde cada proyecto, distancia, tiempo y el
// trazado proyectado a píxeles de las vistas del inicio (mismo encuadre que vista-final.json).
import { readFileSync, writeFileSync } from 'node:fs'
import { WebMercatorViewport } from '@math.gl/web-mercator'
import { PROYECTOS } from '@/lib/proyectos'

const [vistaPath, salidaPath] = process.argv.slice(2)
const VISTAS = JSON.parse(readFileSync(vistaPath, 'utf8'))

// Coordenadas de OpenStreetMap (Nominatim), dic. 2026.
const LUGARES = [
  { id: 'centro', nombre: 'Centro', sub: 'Plaza 25 de Mayo', lngLat: [-58.83951, -27.46333] },
  { id: 'costanera', nombre: 'Costanera', sub: 'Playa Arazaty', lngLat: [-58.85598, -27.47359] },
  { id: 'hospital', nombre: 'Hospital Escuela', sub: 'Av. 3 de Abril', lngLat: [-58.83586, -27.47507] },
  { id: 'terminal', nombre: 'Terminal de ómnibus', sub: 'Av. Maipú', lngLat: [-58.81456, -27.49812] },
  { id: 'unne', nombre: 'UNNE', sub: 'Campus Deodoro Roca', lngLat: [-58.78301, -27.47048] },
  { id: 'puente', nombre: 'Puente a Resistencia', sub: 'Gral. Belgrano', lngLat: [-58.85227, -27.47485] },
  { id: 'aeropuerto', nombre: 'Aeropuerto', sub: 'Cambá Punta', lngLat: [-58.75858, -27.44914] },
] as const

const dormir = (ms: number) => new Promise((r) => setTimeout(r, ms))
async function ruta(a: readonly number[], b: readonly number[]) {
  const url = `https://router.project-osrm.org/route/v1/driving/${a[0]},${a[1]};${b[0]},${b[1]}?overview=full&geometries=geojson`
  const r = await fetch(url, { headers: { 'User-Agent': 'route-precompute-script/1.0' } })
  const j = await r.json()
  if (j.code !== 'Ok') throw new Error(`${url}: ${j.code}`)
  const x = j.routes[0]
  return { km: Math.round(x.distance / 100) / 10, min: Math.max(1, Math.round(x.duration / 60)), coords: x.geometry.coordinates as [number, number][] }
}

const vps = Object.fromEntries(Object.entries(VISTAS).map(([n, s]: [string, any]) => {
  const vp = new WebMercatorViewport({ width: s.css[0], height: s.css[1], ...s.vista })
  const k = s.ancho / s.css[0]
  return [n, (c: readonly number[]) => vp.project([c[0], c[1]]).map((v: number) => Math.round(v * k * 10) / 10)]
}))

const salida = []
for (const l of LUGARES) {
  const desde: Record<string, { km: number; min: number }> = {}
  const trazos: Record<string, Record<string, string>> = {}
  for (const p of PROYECTOS) {
    const r = await ruta([p.centro.lng, p.centro.lat], l.lngLat)
    desde[p.slug] = { km: r.km, min: r.min }
    for (const [n, proyectar] of Object.entries(vps)) {
      // Cada 2 puntos alcanza para un trazo suave a esta escala.
      const pts = r.coords.filter((_, i) => i % 2 === 0 || i === r.coords.length - 1).map((c) => proyectar(c).join(' '))
      ;(trazos[n] ??= {})[p.slug] = 'M' + pts.join('L')
    }
    await dormir(400)
  }
  salida.push({
    id: l.id, nombre: l.nombre, sub: l.sub, desde,
    punto: Object.fromEntries(Object.entries(vps).map(([n, proyectar]) => [n, proyectar(l.lngLat)])),
    trazos,
  })
  console.log(l.id, JSON.stringify(desde))
}
writeFileSync(salidaPath, JSON.stringify(salida))

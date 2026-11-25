// Georreferencia de un loteo: coordenadas del plano (SVG/PDF de mensura) -> lat/lng real.
//
// Transformación conforme (rotación + escala uniforme) desde un punto de referencia, con
// los coeficientes que cada proyecto calibra contra puntos GPS reales o su ortomosaico
// (ver `calibracion` en lib/proyectos/<slug>/index.ts — ahí están los valores y de dónde
// salen). Única implementación: el mapa 2D, el 3D y la ficha de lote la usan todos.
//
// ⚠️ dN = B*dx - A*dy (no -B*dx + A*dy): el signo invertido corre todo ~500 m.
import type { Calibracion } from '@/lib/proyectos/tipos'

export function svgToLngLat(cal: Calibracion, x: number, y: number): [number, number] {
  const [refX, refY] = cal.refSvg
  const [refLng, refLat] = cal.refLngLat
  const mPerDegLng = 111320 * Math.cos((refLat * Math.PI) / 180)
  const banda = cal.bandaInferior
  const dx = x - refX
  const dy = (banda && y > banda.desdeY ? y + banda.offsetY : y) - refY
  const dE = cal.a * dx + cal.b * dy
  const dN = cal.b * dx - cal.a * dy
  return [refLng + dE / mPerDegLng, refLat + dN / 111320]
}

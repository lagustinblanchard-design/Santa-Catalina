// Proyección de puntos del terreno (lng/lat, a nivel del suelo) a direcciones dentro de una
// foto 360 tomada desde `pano`: yaw (giro, positivo hacia la derecha) y pitch (positivo
// hacia arriba), en radianes, que es lo que usa Photo Sphere Viewer.
//
// A la escala de un loteo (< 2 km) la tierra se trata como plana: metros este/norte con
// la misma aproximación que lib/geo/calibration.ts.
import type { Panorama360 } from './tipos'

const RAD = Math.PI / 180

export type Direccion = { yaw: number; pitch: number; distancia: number }

export function direccionHacia(
  pano: Pick<Panorama360, 'lat' | 'lng' | 'altura' | 'rumbo'>,
  [lng, lat]: [number, number],
  alturaPunto = 0,
): Direccion {
  const mPorGradoLng = 111320 * Math.cos(pano.lat * RAD)
  const este = (lng - pano.lng) * mPorGradoLng
  const norte = (lat - pano.lat) * 111320
  const distancia = Math.hypot(este, norte)
  const rumboAlPunto = Math.atan2(este, norte) // desde el norte, en sentido horario
  let yaw = rumboAlPunto - pano.rumbo * RAD
  yaw = Math.atan2(Math.sin(yaw), Math.cos(yaw)) // a (-π, π]
  const pitch = Math.atan2(alturaPunto - pano.altura, Math.max(distancia, 0.01))
  return { yaw, pitch, distancia }
}

/** Polígono del terreno → vértices [yaw, pitch] para un marcador `polygon`. */
export function poligonoEnFoto(
  pano: Pick<Panorama360, 'lat' | 'lng' | 'altura' | 'rumbo'>,
  poligono: [number, number][],
): [number, number][] {
  return poligono.map((c) => {
    const d = direccionHacia(pano, c)
    return [d.yaw, d.pitch]
  })
}

/** Distancia en metros, para elegir el panorama más cercano a un lote. */
export function metros(a: { lat: number; lng: number }, [lng, lat]: [number, number]): number {
  const mPorGradoLng = 111320 * Math.cos(a.lat * RAD)
  return Math.hypot((lng - a.lng) * mPorGradoLng, (lat - a.lat) * 111320)
}

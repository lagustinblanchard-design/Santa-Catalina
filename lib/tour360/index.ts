// Registro de fotos 360 por loteo. PARA CARGAR UNA FOTO NUEVA (ver docs/tour-360.md):
//   1. Copiar la foto 2:1 (equirectangular) a public/tour-360/<slug>/<id>.jpg
//   2. Agregar una entrada en la lista del loteo, abajo, con el GPS y la altura del EXIF.
//   3. Abrir /tour-360?ajustar=1 (o /barrio-independencia/tour-360?ajustar=1) y mover el
//      rumbo hasta que los lotes calcen con la foto; copiar el número a la entrada.
// Mientras la lista de un loteo esté vacía, el tour no se enlaza desde ningún lado y su
// página dice "Pronto"; nada cambia para los visitantes.
import type { Panorama360 } from './tipos'
import { metros } from './proyeccion'

export type { Panorama360 }

export const PANORAMAS: Record<string, Panorama360[]> = {
  'santa-catalina': [
    // {
    //   id: 'centro',
    //   nombre: 'Centro del loteo',
    //   foto: '/tour-360/santa-catalina/centro.jpg',
    //   lat: -27.5302, lng: -58.8055,   // GPS de la foto (EXIF)
    //   altura: 60,                      // altura relativa del vuelo, en metros
    //   rumbo: 0,                        // ajustar con ?ajustar=1
    //   fecha: '2027-01-10',
    // },
  ],
  'barrio-independencia': [],
}

export function panoramasDe(slug: string): Panorama360[] {
  return PANORAMAS[slug] ?? []
}

export function tieneTour(slug: string): boolean {
  return panoramasDe(slug).length > 0
}

/** Ruta pública del tour de cada loteo. */
export function rutaTour(slug: string, lote?: string): string {
  const base = slug === 'santa-catalina' ? '/tour-360' : `/${slug}/tour-360`
  return lote ? `${base}?lote=${encodeURIComponent(lote)}` : base
}

/** El panorama desde el que mejor se ve un punto: el más cercano. */
export function masCercano(panos: Panorama360[], punto: [number, number]): Panorama360 | undefined {
  return panos.reduce<Panorama360 | undefined>(
    (mejor, p) => (!mejor || metros(p, punto) < metros(mejor, punto) ? p : mejor),
    undefined,
  )
}

/**
 * Foto de ejemplo para ver el módulo funcionando antes de tener las del dron
 * (?ejemplo=1): un cielo y un suelo dibujados, con los puntos cardinales en el horizonte,
 * tomados desde el centro del loteo a 80 m. No es una foto real: nunca se muestra sin
 * ?ejemplo=1.
 */
export function panoramaDeEjemplo(centro: { lat: number; lng: number }): Panorama360 {
  return {
    id: 'ejemplo',
    nombre: 'Foto de ejemplo (no es real)',
    foto: '/tour-360/ejemplo.jpg',
    lat: centro.lat,
    lng: centro.lng,
    altura: 80,
    rumbo: 0,
    fecha: '',
  }
}

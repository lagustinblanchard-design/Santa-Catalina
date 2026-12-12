// Registro de loteos. Para sumar uno: crear lib/proyectos/<slug>/ con su index.ts
// (ver santa-catalina/ como modelo) y agregarlo a esta lista.
import type { Proyecto } from './tipos'
import { SANTA_CATALINA } from './santa-catalina'
import { BARRIO_INDEPENDENCIA } from './barrio-independencia'

export type { Proyecto }
export { SANTA_CATALINA, BARRIO_INDEPENDENCIA }

export const PROYECTOS: Proyecto[] = [SANTA_CATALINA, BARRIO_INDEPENDENCIA]

export function getProyecto(slug: string): Proyecto | undefined {
  return PROYECTOS.find((p) => p.slug === slug)
}

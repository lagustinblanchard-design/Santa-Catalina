// Datos del hub que se leen en el servidor. Aparte de lib/lots.ts porque los proyectos
// importan lib/lots y esto importa los proyectos.
import { PROYECTOS } from './proyectos'
import { countByStatus, getLotes } from './lots'
import type { Conteo } from './empresa'

/** Disponibles, reservados y vendidos de cada proyecto, en vivo (planilla o CRM). Los
 *  lotes en acuerdo privado o no comercializables no entran en ninguno de los tres. */
export async function getConteos(): Promise<Record<string, Conteo>> {
  return Object.fromEntries(
    await Promise.all(PROYECTOS.map(async (p) => {
      const c = countByStatus(await getLotes(p))
      return [p.slug, { disponibles: c.DISPONIBLE ?? 0, reservados: c.RESERVADO ?? 0, vendidos: c.VENDIDO ?? 0 }] as const
    })),
  )
}

import type { LotStatus } from './data'
import type { Proyecto } from './proyectos/tipos'

// Disponibilidad de los loteos que viven en el CRM (Barrio Independencia en adelante): la
// carga el agente al reservar y la confirma administración; acá sólo se lee, nunca se escribe.
const CRM_API = (process.env.CRM_API_URL ?? 'https://api.payedesarrollos.com').replace(/\/+$/, '')

const ESTADOS: Record<string, LotStatus> = {
  disponible: 'DISPONIBLE',
  reservado: 'RESERVADO',
  vendido: 'VENDIDO',
  alquilado: 'NO_COMERCIALIZABLE',
  no_disponible: 'NO_COMERCIALIZABLE',
}

/** Estado crudo por id de lote, tal como lo devuelve el CRM. Lanza si el CRM no responde. */
async function fetchCrudo(slug: string): Promise<Record<string, string>> {
  const res = await fetch(`${CRM_API}/desarrollos/${slug}/disponibilidad`, {
    next: { revalidate: 60 },
    signal: AbortSignal.timeout(6000),
  })
  if (!res.ok) throw new Error(`CRM ${res.status} en /desarrollos/${slug}/disponibilidad`)
  const data = (await res.json()) as { lotes?: Record<string, string> }
  if (!data.lotes) throw new Error('CRM: respuesta sin "lotes"')
  return data.lotes
}

export async function fetchLotStatusesCrm(slug: string): Promise<Record<string, LotStatus>> {
  const crudo = await fetchCrudo(slug)
  // Un estado desconocido se muestra como no comercializable: nunca ofrecer un lote dudoso.
  return Object.fromEntries(Object.entries(crudo).map(([id, e]) => [id, ESTADOS[e] ?? 'NO_COMERCIALIZABLE']))
}

/** Para el chequeo diario: cuántos lotes trae el CRM y cuáles no están en el plano de la web. */
export async function checkCrmHealth(proyecto: Proyecto & { disponibilidad: { fuente: 'crm' } }) {
  const crudo = await fetchCrudo(proyecto.disponibilidad.slug)
  const ids = Object.keys(crudo)
  const unrecognized = Object.entries(crudo)
    .filter(([id, e]) => !(e in ESTADOS) || !(id in proyecto.plano.lotes))
    .map(([id, value]) => ({ id, value }))
  const faltantes = Object.keys(proyecto.plano.lotes).filter((id) => !(id in crudo))
  return { totalLots: ids.length, unrecognized, faltantes }
}

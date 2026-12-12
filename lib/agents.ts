/**
 * Agentes con link propio de campaña: santacatalina…/?ref=<código>.
 * El visitante que entra con ?ref= queda asociado a ese agente por REF_TTL_DAYS
 * (components/AgentRef.tsx): todo link a wa.me del sitio sale con "(Ref: CÓDIGO)"
 * al final del mensaje, y si el agente tiene `phone`, va a su WhatsApp en vez
 * del de la oficina. El formulario de contacto también manda el código en el mail, y si
 * el agente tiene `email`, además le llega una copia de la consulta (la oficina la recibe siempre).
 *
 * Para sumar un agente: agregar una entrada acá. El código va en minúsculas,
 * sin espacios (es lo que se pone en el link).
 */
export type Agent = {
  name: string
  /** Formato internacional, ej. '+5493794000000'. Sin phone → WhatsApp de la oficina con el ref marcado. */
  phone?: string
  /** Con email → copia de la consulta del formulario; la oficina (SITE.CONTACT_EMAIL) la recibe siempre, con el ref marcado. */
  email?: string
}

export const AGENTS: Record<string, Agent> = {
  leandro: { name: 'Leandro Blanchard', phone: '+5493794339447', email: 'leandroblanchard@remax.com.ar' },
  fabricio: { name: 'Fabricio Gonzalez', phone: '+5493794866624' },
  agustin: { name: 'Agustin Roch', phone: '+5493794210091' },
  raul: { name: 'Raul Andres Barone', phone: '+5493794610871' },
  ramiro: { name: 'Ramiro Ibarra', phone: '+5493794348490' },
  lucas: { name: 'Lucas Welbers', phone: '+5493794743175' },
  jorge: { name: 'Jorge Duarte', phone: '+5493794391436' },
  diego: { name: 'Diego Avalos', phone: '+5491132265178' },
  ely: { name: 'Ely', phone: '+5493644625772' },
  jose: { name: 'Jose Gonzalez', phone: '+5493794024942' },
  mariel: { name: 'Mariel', phone: '+5493777679237' },
  nicolas: { name: 'Nicolas', phone: '+5493794895606' },
}

export const REF_STORAGE_KEY = 'sc_ref'
export const REF_TTL_DAYS = 30

/** Ref vigente guardado en este navegador, o null. Solo cliente. */
export function getStoredRef(): string | null {
  try {
    const raw = localStorage.getItem(REF_STORAGE_KEY)
    if (!raw) return null
    const { code, ts } = JSON.parse(raw) as { code: string; ts: number }
    if (!Object.hasOwn(AGENTS, code) || Date.now() - ts > REF_TTL_DAYS * 86_400_000) return null
    return code
  } catch {
    return null
  }
}

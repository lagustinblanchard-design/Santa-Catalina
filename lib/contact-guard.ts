/**
 * Frenos contra bots para el formulario de contacto (app/api/contact/route.ts).
 *
 * Antes la ruta aceptaba cualquier cantidad de envíos, de cualquier largo: un bot podía
 * mandar miles de consultas, gastar la cuota de Resend y tapar las consultas reales.
 * Acá van, de más barato a más caro:
 *
 * 1. Campo trampa (`website`): invisible para personas, los bots lo llenan. Si viene con
 *    algo, se responde "ok" sin mandar nada (el bot no se entera de que lo frenamos).
 * 2. Tiempo mínimo: el formulario manda cuántos ms pasaron desde que se mostró. Menos
 *    de 2 s es un bot. Si no viene (un formulario viejo), no se exige.
 * 3. Largos máximos y teléfono de 8 a 15 dígitos (lib/contact-limits.ts).
 * 4. Límite por IP: 5 envíos cada 10 minutos. Es en memoria de cada instancia de
 *    Vercel, así que es un freno "de buena fe", no exacto; alcanza contra un bot simple.
 * 5. Captcha invisible de Cloudflare Turnstile, dormido hasta que existan
 *    NEXT_PUBLIC_TURNSTILE_SITE_KEY y TURNSTILE_SECRET_KEY (mismo patrón que Analytics:
 *    sin las env vars no cambia nada).
 */

import { LIMITS, TELEFONO_MSG, telefonoValido } from './contact-limits'
export { LIMITS }

// 16 KB alcanzan de sobra para 4 campos con sus largos máximos.
export const MAX_BODY_BYTES = 16 * 1024

export const MIN_FILL_MS = 2000

const RATE_WINDOW_MS = 10 * 60 * 1000
const RATE_MAX = 5
const hits = new Map<string, number[]>()

/** IP del visitante. En Vercel, x-real-ip y x-forwarded-for los pone la plataforma
 * (no se pasan los que manda el cliente), así que no se pueden falsear desde afuera. */
export function clientIp(request: Request): string {
  const real = request.headers.get('x-real-ip')?.trim()
  if (real) return real
  const fwd = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
  return fwd || 'desconocida'
}

/** true si la IP todavía puede enviar; registra el intento. */
export function allowByRate(ip: string, now = Date.now()): boolean {
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < RATE_WINDOW_MS)
  if (recent.length >= RATE_MAX) {
    hits.set(ip, recent)
    return false
  }
  recent.push(now)
  hits.set(ip, recent)
  // Limpieza simple para que el mapa no crezca sin fin en una instancia de larga vida.
  if (hits.size > 5000) {
    for (const [k, v] of hits) if (!v.some((t) => now - t < RATE_WINDOW_MS)) hits.delete(k)
  }
  return true
}

export type GuardInput = {
  name: string
  phone: string
  interest: string
  message: string
  website: unknown
  elapsedMs: unknown
}

/** 'bot' = responder ok sin enviar; string = error para el visitante; null = pasa. */
export function checkFields(f: GuardInput): 'bot' | string | null {
  if (typeof f.website === 'string' && f.website.trim() !== '') return 'bot'
  if (typeof f.elapsedMs === 'number' && Number.isFinite(f.elapsedMs) && f.elapsedMs < MIN_FILL_MS) return 'bot'

  if (!f.name || !f.phone) return 'Nombre y teléfono son obligatorios'
  if (
    f.name.length > LIMITS.name ||
    f.phone.length > LIMITS.phone ||
    f.interest.length > LIMITS.interest ||
    f.message.length > LIMITS.message
  ) {
    return 'Algún campo es demasiado largo'
  }
  if (!telefonoValido(f.phone)) return TELEFONO_MSG
  return null
}

const TURNSTILE_SECRET = process.env.TURNSTILE_SECRET_KEY
const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY

/** Sólo se exige captcha si están las dos claves: con una sola, el formulario
 * quedaría trabado (sin widget) o sin verificar. */
export const turnstileEnabled = Boolean(TURNSTILE_SECRET && TURNSTILE_SITE_KEY)

export async function verifyTurnstile(token: unknown, ip: string): Promise<boolean> {
  if (!turnstileEnabled) return true
  if (typeof token !== 'string' || !token || token.length > 2048) return false
  try {
    const body = new URLSearchParams({ secret: TURNSTILE_SECRET as string, response: token })
    if (ip !== 'desconocida') body.set('remoteip', ip)
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body,
    })
    const data = (await res.json().catch(() => null)) as { success?: boolean } | null
    return data?.success === true
  } catch (err) {
    console.error('[contact] Turnstile no respondió:', err)
    return false
  }
}

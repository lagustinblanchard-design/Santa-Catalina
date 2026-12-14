/**
 * Cliente del portal "Mi lote" (compradores). SOLO se usa del lado del servidor (Server
 * Components y Server Actions de app/mi-lote): habla con la API /portal del CRM
 * (paye-propiedades-web) con un secreto compartido que nunca llega al navegador.
 *
 * Variables de entorno (Vercel, sin NEXT_PUBLIC_):
 * - PORTAL_API_URL: base de la API del CRM, ej. https://api.payedesarrollos.com
 * - PORTAL_SERVICE_KEY: el mismo valor que PORTAL_SERVICE_KEY del CRM.
 * Si falta alguna, /mi-lote responde 404 (el portal queda apagado).
 *
 * La sesión del comprador es un token opaco en una cookie httpOnly (no la lee el JavaScript de
 * la página). El CRM guarda solo su hash y la puede cortar en cualquier momento.
 */
import { cache } from 'react'
import { cookies, headers } from 'next/headers'

export const COOKIE_SESION = 'mi_lote_sesion'
export const COOKIE_DOC = 'mi_lote_doc' // documento entre "pedir código" e "ingresar" (10 min)

const API = (process.env.PORTAL_API_URL || '').replace(/\/+$/, '')
const KEY = process.env.PORTAL_SERVICE_KEY || ''

export function portalActivo(): boolean {
  return !!API && !!KEY
}

export type Cuota = {
  nro: number
  vencimiento: string | null
  estado: 'pagada' | 'parcial' | 'pendiente' | string
  monto_usd: number
  pagado_usd: number
  falta_usd: number
  fecha_pago: string | null
  vencida: boolean
}

export type Recibo = { nro: string; fecha: string | null; concepto: string; monto_usd: number; metodo: string }

export type Lote = {
  id: number
  proyecto: string
  proyecto_nombre: string
  mz: string
  lote: string
  m2: string
  estado: 'financiando' | 'libre_de_deuda' | 'contado' | string
  plan_cuotas: number | null
  valor_lote_usd: number
  pagado_usd: number
  falta_usd: number
  pct_pagado: number
  entrega_usd: number
  entrega_pendiente_usd: number
  cuotas_pagadas: number
  cuotas_total: number
  cuota_parcial: { nro: number; pagado_usd: number; falta_usd: number } | null
  proxima_cuota: { nro: number; vencimiento: string | null; monto_usd: number; vencida: boolean } | null
  cuotas_vencidas: number
  agente: { nombre: string; whatsapp: string } | null
}

export type MisDatos = { nombre: string; lotes: Lote[]; actualizado_en: string | null }

/** No hay sesión (sinCookie) o el CRM la rechazó por vencida o cortada. */
export class SesionVencida extends Error {
  constructor(readonly sinCookie = false) {
    super('sesion')
  }
}

export async function ipCliente(): Promise<string> {
  const h = await headers()
  return (h.get('x-forwarded-for') || h.get('x-real-ip') || '').split(',')[0].trim()
}

async function llamar(path: string, init: { method?: string; body?: unknown; token?: string } = {}): Promise<Response> {
  const h: Record<string, string> = {
    'X-Portal-Key': KEY,
    'X-Portal-Ip': await ipCliente(),
    Accept: 'application/json',
  }
  if (init.body !== undefined) h['Content-Type'] = 'application/json'
  if (init.token) h.Authorization = `Bearer ${init.token}`
  return fetch(`${API}/portal${path}`, {
    method: init.method || 'GET',
    headers: h,
    body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
    cache: 'no-store',
    signal: AbortSignal.timeout(15000),
  })
}

export async function tokenActual(): Promise<string | null> {
  return (await cookies()).get(COOKIE_SESION)?.value || null
}

/** GET autenticado. Lanza SesionVencida si no hay sesión o el CRM la rechaza. */
async function leer<T>(path: string): Promise<T> {
  const token = await tokenActual()
  if (!token) throw new SesionVencida(true)
  const r = await llamar(path, { token })
  if (r.status === 401) throw new SesionVencida()
  if (!r.ok) throw new Error(`portal ${path}: ${r.status}`)
  return (await r.json()) as T
}

// cache(): el layout y la página piden lo mismo en un render; así va una sola llamada al CRM.
export const misDatos = cache(() => leer<MisDatos>('/yo'))
export const cuotasDe = (loteId: number) => leer<{ lote: Lote; cuotas: Cuota[] }>(`/lotes/${loteId}/cuotas`)
export const recibosDe = (loteId: number) => leer<{ lote: Lote; recibos: Recibo[] }>(`/lotes/${loteId}/recibos`)

export async function pedirCodigoApi(documento: string, canal: 'whatsapp' | 'email'): Promise<{ ok: boolean; error?: string }> {
  const r = await llamar('/codigo', { method: 'POST', body: { documento, canal } })
  if (r.status === 429) return { ok: false, error: (await r.json().catch(() => ({})))?.detail || 'Esperá unos minutos.' }
  return { ok: r.ok, error: r.ok ? undefined : 'No pudimos mandar el código. Probá de nuevo en un rato.' }
}

export async function entrarApi(documento: string, codigo: string): Promise<{ token: string; vence_en: string } | null> {
  const r = await llamar('/entrar', { method: 'POST', body: { documento, codigo } })
  if (!r.ok) return null
  return (await r.json()) as { token: string; vence_en: string }
}

export async function salirApi(token: string): Promise<void> {
  await llamar('/salir', { method: 'POST', token }).catch(() => undefined)
}

export async function consultaApi(loteId: number, motivo: string, mensaje: string): Promise<{ ok: boolean; error?: string }> {
  const token = await tokenActual()
  if (!token) throw new SesionVencida()
  const r = await llamar(`/lotes/${loteId}/consulta`, { method: 'POST', token, body: { motivo, mensaje } })
  if (r.status === 401) throw new SesionVencida()
  if (r.status === 429) return { ok: false, error: (await r.json().catch(() => ({})))?.detail }
  return { ok: r.ok, error: r.ok ? undefined : 'No se pudo enviar. Probá de nuevo o escribinos por WhatsApp.' }
}

// --- Formato ------------------------------------------------------------------------------------

export function usd(n: number): string {
  return 'USD ' + Math.round(n).toLocaleString('es-AR')
}

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']

export function fecha(iso: string | null, corta = false): string {
  if (!iso) return 'sin fecha'
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number)
  return corta ? `${d}/${m}/${y}` : `${d} de ${MESES[m - 1]} de ${y}`
}

export function elegirLote(lotes: Lote[], param: string | string[] | undefined): Lote | undefined {
  const id = Number(Array.isArray(param) ? param[0] : param)
  return lotes.find((l) => l.id === id) || lotes[0]
}

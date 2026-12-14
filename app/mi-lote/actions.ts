'use server'
/**
 * Acciones del portal "Mi lote". Corren en el servidor del sitio: el documento, el código y
 * la sesión nunca pasan por la URL ni quedan al alcance del JavaScript de la página.
 */
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import {
  COOKIE_DOC,
  COOKIE_SESION,
  SesionVencida,
  consultaApi,
  entrarApi,
  pedirCodigoApi,
  salirApi,
  tokenActual,
} from '@/lib/mi-lote'

export type Estado = { error?: string; ok?: boolean }

const BASE = { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax' as const, path: '/mi-lote' }

function soloDigitos(v: FormDataEntryValue | null): string {
  return String(v ?? '').replace(/\D/g, '')
}

export async function pedirCodigo(_prev: Estado, form: FormData): Promise<Estado> {
  const documento = soloDigitos(form.get('documento'))
  const canal = form.get('canal') === 'email' ? 'email' : 'whatsapp'
  if (documento.length < 7 || documento.length > 11) return { error: 'Revisá el número: DNI (7 u 8 números) o CUIT (11).' }
  const r = await pedirCodigoApi(documento, canal)
  if (!r.ok) return { error: r.error }
  ;(await cookies()).set(COOKIE_DOC, documento, { ...BASE, maxAge: 15 * 60 })
  redirect('/mi-lote/codigo')
}

export async function entrar(_prev: Estado, form: FormData): Promise<Estado> {
  const jar = await cookies()
  const documento = jar.get(COOKIE_DOC)?.value
  if (!documento) redirect('/mi-lote')
  const codigo = soloDigitos(form.get('codigo'))
  if (codigo.length !== 6) return { error: 'El código tiene 6 números.' }
  const s = await entrarApi(documento, codigo)
  if (!s) return { error: 'El código no es correcto o ya venció. Revisalo o pedí uno nuevo.' }
  jar.delete({ name: COOKIE_DOC, path: '/mi-lote' })
  jar.set(COOKIE_SESION, s.token, { ...BASE, expires: new Date(s.vence_en) })
  redirect('/mi-lote/inicio')
}

export async function salir(): Promise<void> {
  const token = await tokenActual()
  if (token) await salirApi(token)
  ;(await cookies()).delete({ name: COOKIE_SESION, path: '/mi-lote' })
  redirect('/mi-lote')
}

export async function consultar(_prev: Estado, form: FormData): Promise<Estado> {
  // El CRM revisa que el lote sea del titular de la sesión: un número cambiado a mano da 404.
  const loteId = Number(form.get('lote'))
  if (!Number.isInteger(loteId) || loteId <= 0) return { error: 'No se pudo enviar.' }
  const motivo = String(form.get('motivo') ?? 'otro').slice(0, 20)
  const mensaje = String(form.get('mensaje') ?? '').trim().slice(0, 1500)
  if (mensaje.length < 5) return { error: 'Contanos un poco más.' }
  try {
    const r = await consultaApi(loteId, motivo, mensaje)
    return r.ok ? { ok: true } : { error: r.error || 'No se pudo enviar.' }
  } catch (e) {
    if (e instanceof SesionVencida) redirect('/mi-lote/salir')
    throw e
  }
}

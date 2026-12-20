/**
 * Recibe el formulario de contacto (components/ContactForm.tsx) y lo manda por
 * mail vía Resend a SITE.CONTACT_EMAIL (y una copia al agente, si llegó por su link ?ref= y tiene email). Antes esto era un link `mailto:` que
 * dependía de que el visitante tuviera un cliente de correo configurado —
 * si no lo tenía, no pasaba nada y el formulario igual mostraba "enviado".
 * Esta ruta confirma la entrega real antes de mostrar éxito.
 */
import { sendAlertEmail } from '@/lib/alert-email'
import { SITE } from '@/lib/data'
import { AGENTS } from '@/lib/agents'
import { EMPRESA } from '@/lib/empresa'
import { MAX_BODY_BYTES, allowByRate, checkFields, clientIp, verifyTurnstile } from '@/lib/contact-guard'

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

export async function POST(request: Request) {
  // Frenos contra bots: ver lib/contact-guard.ts.
  if (Number(request.headers.get('content-length') ?? 0) > MAX_BODY_BYTES) {
    return Response.json({ ok: false, error: 'Consulta demasiado larga' }, { status: 413 })
  }
  const ip = clientIp(request)
  if (!allowByRate(ip)) {
    return Response.json(
      { ok: false, error: 'Recibimos varias consultas seguidas. Probá en unos minutos o escribinos por WhatsApp.' },
      { status: 429 }
    )
  }

  let body: {
    name?: unknown; phone?: unknown; interest?: unknown; message?: unknown; ref?: unknown
    website?: unknown; elapsedMs?: unknown; captcha?: unknown; sitio?: unknown
  }
  try {
    const raw = await request.text()
    if (raw.length > MAX_BODY_BYTES) {
      return Response.json({ ok: false, error: 'Consulta demasiado larga' }, { status: 413 })
    }
    body = JSON.parse(raw)
    if (!body || typeof body !== 'object') throw new Error('no es un objeto')
  } catch {
    return Response.json({ ok: false, error: 'JSON inválido' }, { status: 400 })
  }

  const name = typeof body.name === 'string' ? body.name.trim() : ''
  const phone = typeof body.phone === 'string' ? body.phone.trim() : ''
  const interest = typeof body.interest === 'string' ? body.interest.trim() : ''
  const message = typeof body.message === 'string' ? body.message.trim() : ''
  const agent = typeof body.ref === 'string' && Object.hasOwn(AGENTS, body.ref) ? AGENTS[body.ref] : undefined

  const problem = checkFields({ name, phone, interest, message, website: body.website, elapsedMs: body.elapsedMs })
  // Bot: se le contesta "ok" para que no reintente con otra estrategia, y no se manda nada.
  if (problem === 'bot') return Response.json({ ok: true })
  if (problem) return Response.json({ ok: false, error: problem }, { status: 400 })

  if (!(await verifyTurnstile(body.captcha, ip))) {
    return Response.json({ ok: false, error: 'No pudimos verificar el envío. Probá de nuevo.' }, { status: 400 })
  }

  // El formulario institucional (components/hub/ContactoHub.tsx) marca sitio: va a la casilla de
  // Payé Desarrollos cuando exista; mientras tanto, a la misma oficina que Santa Catalina.
  const hub = body.sitio === 'paye-desarrollos'
  const sitio = hub ? EMPRESA.nombre : SITE.name
  const destino = hub ? EMPRESA.email ?? SITE.CONTACT_EMAIL : SITE.CONTACT_EMAIL

  const html = `
    <p><strong>Nueva consulta desde el sitio de ${escapeHtml(sitio)}</strong></p>
    <ul>
      <li><strong>Nombre:</strong> ${escapeHtml(name)}</li>
      <li><strong>Teléfono:</strong> ${escapeHtml(phone)}</li>
      <li><strong>Interés:</strong> ${escapeHtml(interest) || '—'}</li>
      ${agent ? `<li><strong>Agente (ref):</strong> ${escapeHtml(agent.name)} — ${escapeHtml(String(body.ref).toUpperCase())}</li>` : ''}
    </ul>
    ${message ? `<p><strong>Mensaje:</strong><br>${escapeHtml(message).replace(/\n/g, '<br>')}</p>` : ''}
  `.trim()

  const subject = `Consulta ${sitio} — ${interest || name}${agent ? ` [Ref: ${String(body.ref).toUpperCase()}]` : ''}`
  // La oficina recibe siempre todas las consultas; el agente del link, una copia aparte.
  const result = await sendAlertEmail(subject, html, destino)

  if (!result.sent) {
    // El detalle técnico de Resend queda en los logs de Vercel, no en el navegador.
    console.error(`[contact] consulta no enviada: ${result.reason}`)
    return Response.json({ ok: false, error: 'No se pudo enviar la consulta' }, { status: 502 })
  }

  // Copia al agente sin cortar la respuesta: si falla, la consulta ya llegó a la oficina.
  if (agent?.email) {
    const copia = await sendAlertEmail(subject, html, agent.email)
    if (!copia.sent) console.error(`[contact] copia a ${agent.email} no enviada: ${copia.reason}`)
  }
  return Response.json({ ok: true })
}

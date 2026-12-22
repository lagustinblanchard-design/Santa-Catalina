/**
 * Recibe el formulario de contacto (components/ContactForm.tsx) y lo manda por
 * mail vía Resend a SITE.CONTACT_EMAIL (y una copia al agente, si llegó por su link ?ref= y tiene email). Antes esto era un link `mailto:` que
 * dependía de que el visitante tuviera un cliente de correo configurado —
 * si no lo tenía, no pasaba nada y el formulario igual mostraba "enviado".
 * Esta ruta confirma la entrega real antes de mostrar éxito.
 *
 * Además carga la consulta como lead en el CRM (lib/crm-lead.ts): así el interesado queda en el
 * reparto de leads aunque nadie lea el mail. Alcanza con que llegue por una de las dos vías para
 * mostrar "enviado". Va primero el CRM para que el mail pueda avisar si la carga falló; si el que
 * falla es el mail, queda como error en los logs de Vercel.
 */
import { sendAlertEmail } from '@/lib/alert-email'
import { enviarLeadCrm } from '@/lib/crm-lead'
import { SITE } from '@/lib/data'
import { AGENTS } from '@/lib/agents'
import { MAX_BODY_BYTES, allowByRate, checkFields, clientIp, verifyTurnstile } from '@/lib/contact-guard'

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid']

/** Solo los parámetros de campaña conocidos, como texto corto. */
function cleanUtm(raw: unknown): Record<string, string> | null {
  if (!raw || typeof raw !== 'object') return null
  const out: Record<string, string> = {}
  for (const k of UTM_KEYS) {
    const v = (raw as Record<string, unknown>)[k]
    if (typeof v === 'string' && v) out[k] = v.slice(0, 200)
  }
  return Object.keys(out).length ? out : null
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
    website?: unknown; elapsedMs?: unknown; captcha?: unknown; utm?: unknown; page?: unknown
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

  const html = `
    <p><strong>Nueva consulta desde el sitio de ${escapeHtml(SITE.name)}</strong></p>
    <ul>
      <li><strong>Nombre:</strong> ${escapeHtml(name)}</li>
      <li><strong>Teléfono:</strong> ${escapeHtml(phone)}</li>
      <li><strong>Interés:</strong> ${escapeHtml(interest) || '—'}</li>
      ${agent ? `<li><strong>Agente (ref):</strong> ${escapeHtml(agent.name)} — ${escapeHtml(String(body.ref).toUpperCase())}</li>` : ''}
    </ul>
    ${message ? `<p><strong>Mensaje:</strong><br>${escapeHtml(message).replace(/\n/g, '<br>')}</p>` : ''}
  `.trim()

  const subject = `Consulta ${SITE.name} — ${interest || name}${agent ? ` [Ref: ${String(body.ref).toUpperCase()}]` : ''}`
  // Ninguna de las dos vías lanza, y las dos tienen tiempo máximo.
  const crm = await enviarLeadCrm({
    nombre: name,
    telefono: phone,
    interes: interest,
    mensaje: message,
    ref: agent ? String(body.ref) : null,
    utm: cleanUtm(body.utm),
    page: typeof body.page === 'string' ? body.page.slice(0, 200) : null,
  })
  // La oficina recibe siempre todas las consultas; el agente del link, una copia aparte.
  const result = crm.saved
    ? await sendAlertEmail(subject, html, SITE.CONTACT_EMAIL)
    : await sendAlertEmail(
        `[NO ENTRÓ AL CRM] ${subject}`,
        `<p style="color:#AA1120"><strong>Esta consulta no entró al CRM. Buscala por teléfono y, si no está, cargala a mano.</strong><br>
        <small>Motivo: ${escapeHtml(crm.reason ?? 'desconocido')}</small></p>
        ${html}`,
        SITE.CONTACT_EMAIL
      )

  // El detalle técnico queda en los logs de Vercel, no en el navegador.
  if (!crm.saved) console.error(`[contact] la consulta NO entró al CRM (mail a la oficina: ${result.sent ? 'sí' : 'no'}): ${crm.reason}`)
  if (!result.sent) {
    console.error(`[contact] el mail a la oficina NO salió (CRM: ${crm.saved ? 'sí' : 'no'}): ${result.reason}`)
    // Si el CRM la guardó, el interesado no se pierde: se muestra "enviado" igual.
    if (!crm.saved) return Response.json({ ok: false, error: 'No se pudo enviar la consulta' }, { status: 502 })
    return Response.json({ ok: true })
  }

  // Copia al agente sin cortar la respuesta: si falla, la consulta ya llegó a la oficina.
  if (agent?.email) {
    const copia = await sendAlertEmail(subject, html, agent.email)
    if (!copia.sent) console.error(`[contact] copia a ${agent.email} no enviada: ${copia.reason}`)
  }
  return Response.json({ ok: true })
}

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

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

export async function POST(request: Request) {
  let body: { name?: unknown; phone?: unknown; interest?: unknown; message?: unknown; ref?: unknown; sitio?: unknown }
  try {
    body = await request.json()
  } catch {
    return Response.json({ ok: false, error: 'JSON inválido' }, { status: 400 })
  }

  const name = typeof body.name === 'string' ? body.name.trim() : ''
  const phone = typeof body.phone === 'string' ? body.phone.trim() : ''
  const interest = typeof body.interest === 'string' ? body.interest.trim() : ''
  const message = typeof body.message === 'string' ? body.message.trim() : ''
  const agent = typeof body.ref === 'string' && Object.hasOwn(AGENTS, body.ref) ? AGENTS[body.ref] : undefined

  if (!name || !phone) {
    return Response.json({ ok: false, error: 'Nombre y teléfono son obligatorios' }, { status: 400 })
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
    return Response.json({ ok: false, error: result.reason }, { status: 502 })
  }

  // Copia al agente sin cortar la respuesta: si falla, la consulta ya llegó a la oficina.
  if (agent?.email) {
    const copia = await sendAlertEmail(subject, html, agent.email)
    if (!copia.sent) console.error(`[contact] copia a ${agent.email} no enviada: ${copia.reason}`)
  }
  return Response.json({ ok: true })
}

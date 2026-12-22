// Alerta por email para el cron de salud del Sheet (app/api/cron/check-lot-sync).
// Vía la API REST de Resend con fetch directo — sin sumar el SDK como dependencia,
// mismo criterio que lib/sheets.ts (fetch crudo en vez de la librería oficial de Sheets).
//
// No hace nada si falta RESEND_API_KEY o ALERT_EMAIL_TO (mismo patrón que
// components/Analytics.tsx: dormido hasta tener las env vars reales, nunca rompe).
const RESEND_API_KEY = process.env.RESEND_API_KEY
const ALERT_EMAIL_TO = process.env.ALERT_EMAIL_TO
// onboarding@resend.dev: remitente de prueba de Resend. OJO: sólo entrega a la casilla dueña de
// la cuenta de Resend; a cualquier otra responde 403. Para mandar a otras casillas hay que
// verificar un dominio en Resend y cargar ALERT_EMAIL_FROM.
const ALERT_EMAIL_FROM = process.env.ALERT_EMAIL_FROM ?? 'onboarding@resend.dev'

// `to` es opcional (default ALERT_EMAIL_TO) para poder reusar el mismo envío
// de Resend tanto para las alertas de salud del cron como para las consultas
// del formulario de contacto (ver app/api/contact/route.ts), que van a
// SITE.CONTACT_EMAIL en vez de a la casilla de alertas técnicas.
//
// Nunca lanza ni se queda colgado: quien llama tiene que mirar `sent` y registrar `reason`.
export async function sendAlertEmail(subject: string, html: string, to?: string): Promise<{ sent: boolean; reason?: string }> {
  const recipient = to ?? ALERT_EMAIL_TO
  if (!RESEND_API_KEY || !recipient) {
    return { sent: false, reason: 'RESEND_API_KEY o destinatario no configurados' }
  }

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: `Santa Catalina <${ALERT_EMAIL_FROM}>`,
        to: [recipient],
        subject,
        html,
      }),
      signal: AbortSignal.timeout(8000),
    })

    if (!res.ok) {
      return { sent: false, reason: `Resend respondió ${res.status}: ${await res.text()}` }
    }
    return { sent: true }
  } catch (e) {
    return { sent: false, reason: `Resend no respondió: ${e instanceof Error ? e.message : String(e)}` }
  }
}

// Carga de las consultas del formulario de contacto como lead en el CRM (api.payedesarrollos.com,
// POST /leads/formulario-web). Se llama solo desde el servidor (app/api/contact/route.ts), después de
// los frenos contra bots, con la clave CRM_LEADS_KEY: el navegador nunca la ve.
//
// Dormido sin CRM_LEADS_KEY (mismo criterio que lib/alert-email.ts): el formulario sigue mandando el
// mail como siempre y esto no hace nada. Nunca lanza: si el CRM no responde, la consulta igual llegó
// por mail y el error queda en los logs de Vercel.
const CRM_API = (process.env.CRM_API_URL ?? 'https://api.payedesarrollos.com').replace(/\/+$/, '')
const CRM_LEADS_KEY = process.env.CRM_LEADS_KEY

export type LeadWeb = {
  nombre: string
  telefono: string
  interes: string
  mensaje: string
  ref?: string | null
  utm?: Record<string, string> | null
  page?: string | null
}

export async function enviarLeadCrm(lead: LeadWeb): Promise<{ saved: boolean; reason?: string }> {
  if (!CRM_LEADS_KEY) return { saved: false, reason: 'CRM_LEADS_KEY no configurada' }
  try {
    const res = await fetch(`${CRM_API}/leads/formulario-web`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Web-Leads-Key': CRM_LEADS_KEY },
      body: JSON.stringify(lead),
      cache: 'no-store',
      signal: AbortSignal.timeout(6000),
    })
    if (!res.ok) return { saved: false, reason: `CRM respondió ${res.status}: ${(await res.text()).slice(0, 300)}` }
    return { saved: true }
  } catch (e) {
    return { saved: false, reason: `CRM no respondió: ${e instanceof Error ? e.message : String(e)}` }
  }
}

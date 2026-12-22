/**
 * Chequeo diario de salud del Sheet de disponibilidad (Vercel Cron, ver vercel.json).
 *
 * fetchLotStatuses() (lib/sheets.ts), el que usa la página en cada carga, ya resuelve
 * cualquier falla en silencio — si una manzana no parsea bien, esa manzana cae al
 * respaldo del proyecto y nadie se entera. Esta ruta corre el mismo
 * fetch por separado una vez al día sólo para levantar la mano si algo está roto:
 * si el total no da los lotes esperados del proyecto o alguna manzana quedó en 0, manda un mail (vía
 * lib/alert-email.ts). Si todo está bien, no manda nada — no hace falta un mail
 * diario de "todo ok".
 *
 * Protegida con CRON_SECRET: Vercel manda `Authorization: Bearer $CRON_SECRET` en
 * cada invocación programada (ver https://vercel.com/docs/cron-jobs/manage-cron-jobs).
 * En producción la clave es obligatoria (está cargada en Vercel desde sep. 2026): si
 * faltara, la ruta se niega en vez de quedar abierta, para que nadie pueda dispararla
 * (y gastar la cuota de Resend) pegándole a la URL. En local y en previews sin la clave,
 * sigue corriendo libre para poder probarla.
 */
import { checkSheetHealth, type SheetHealthReport } from '@/lib/sheets'
import { sendAlertEmail } from '@/lib/alert-email'
import { PROYECTOS, type Proyecto } from '@/lib/proyectos'

// Corre el chequeo de cada loteo registrado por separado: una planilla rota no tapa a las demás.
async function checkProyecto(p: Proyecto) {
  let report: SheetHealthReport
  try {
    report = await checkSheetHealth(p)
  } catch (err) {
    // El fetch mismo reventó (no sólo una manzana vacía) — es la falla más severa posible.
    const message = err instanceof Error ? err.message : String(err)
    const alert = await sendAlertEmail(
      `🔴 ${p.nombre} — el chequeo de disponibilidad no pudo correr`,
      `<p>El chequeo diario de disponibilidad (${p.disponibilidad.fuente}) falló por completo (no una manzana puntual, el proceso entero):</p><pre>${message}</pre>`
    )
    return { proyecto: p.nombre, ok: false, error: message, alert }
  }

  if (report.ok) return report

  // Loteos en el CRM: el problema es de datos cargados (lote de más/de menos o estado raro), no de una hoja.
  if (p.disponibilidad.fuente === 'crm') {
    const html = `
      <p>El chequeo diario de disponibilidad de ${p.nombre} (CRM) encontró un problema:</p>
      <ul>
        <li><strong>Lotes en el CRM:</strong> ${report.totalLots} (esperado: ${report.expectedTotal})</li>
        <li><strong>Lotes a revisar:</strong> ${report.unrecognized.map((u) => `${u.id} = "${u.value}"`).join(', ') || 'ninguno'}</li>
      </ul>
      <p>Los lotes con estado desconocido se muestran como no comercializables. Revisar el desarrollo
      en el CRM (ref. externa de cada lote = id en la web, p. ej. M1-L1).</p>
      <p style="color:#888;font-size:12px">Chequeado: ${report.checkedAt}</p>
    `
    const alert = await sendAlertEmail(`🔴 ${p.nombre} — disponibilidad desincronizada`, html)
    return { ...report, alert }
  }

  const html = `
    <p>El chequeo diario de disponibilidad de ${p.nombre} encontró un problema:</p>
    <ul>
      <li><strong>Total de lotes encontrados:</strong> ${report.totalLots} (esperado: ${report.expectedTotal})</li>
      <li><strong>Manzanas sin datos:</strong> ${report.emptyBlocks.length ? report.emptyBlocks.join(', ') : 'ninguna'}</li>
      <li><strong>Estados que el sitio no reconoce:</strong> ${
        report.unrecognized.length
          ? report.unrecognized.map((u) => `${u.id} = "${u.value}"`).join(', ') +
            ' — el sitio los muestra como VENDIDO. Corregir el texto en el Excel o avisar para que el sitio lo reconozca.'
          : 'ninguno'
      }</li>
    </ul>
    <p>Mientras esto no se resuelva, esas manzanas se muestran en el sitio con el dato
    de respaldo (que puede estar desactualizado), no con el Excel real. Revisar el
    Google Sheet de disponibilidad — es posible que alguien haya cambiado el nombre de
    una hoja, reordenado columnas, o que el Sheet no esté publicado a la web.</p>
    <p style="color:#888;font-size:12px">Chequeado: ${report.checkedAt}</p>
  `
  const alert = await sendAlertEmail(`🔴 ${p.nombre} — disponibilidad desincronizada`, html)
  return { ...report, alert }
}

export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET
  if (cronSecret) {
    const auth = request.headers.get('authorization')
    if (auth !== `Bearer ${cronSecret}`) {
      return Response.json({ error: 'unauthorized' }, { status: 401 })
    }
  } else if (process.env.VERCEL_ENV === 'production') {
    console.error('[cron] falta CRON_SECRET en producción: la ruta queda cerrada hasta cargarla')
    return Response.json({ error: 'unauthorized' }, { status: 401 })
  }

  const results = await Promise.all(PROYECTOS.map(checkProyecto))
  const ok = results.every((r) => r.ok)
  // Hay un problema y el mail no salió: es la única alarma, así que queda como error en los logs
  // y la corrida figura fallida (500) en Vercel.
  const sinAviso = results.filter((r) => 'alert' in r && !r.alert.sent)
  for (const r of sinAviso) {
    if ('alert' in r) console.error(`[cron] ${r.proyecto}: hay un problema de disponibilidad y el mail de alerta NO salió: ${r.alert.reason}`)
  }
  const falla = sinAviso.length > 0 || results.some((r) => 'error' in r)
  return Response.json({ ok, proyectos: results }, { status: falla ? 500 : 200 })
}

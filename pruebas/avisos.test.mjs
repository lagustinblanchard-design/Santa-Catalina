// Los avisos no se pierden en silencio: ni la alerta del cron ni las consultas del formulario.
import { test, beforeEach } from 'node:test'
import assert from 'node:assert/strict'

Object.assign(process.env, {
  RESEND_API_KEY: 'prueba', CRM_LEADS_KEY: 'prueba', CRON_SECRET: 'prueba', ALERT_EMAIL_TO: 'alertas@example.com',
})
const { POST } = await import('@/app/api/contact/route')
const cron = await import('@/app/api/cron/check-lot-sync/route')
const { sendAlertEmail } = await import('@/lib/alert-email')

const ok = () => new Response('{}', { status: 201 })
const sinRed = () => { throw new Error('sin red') }
const rechaza = (codigo) => () => new Response('rechazado', { status: codigo })

let resend, crm, mails, errores, senales
beforeEach(() => { resend = ok; crm = ok; mails = []; errores = []; senales = [] })
console.error = (...a) => errores.push(a.join(' '))
globalThis.fetch = async (url, init) => {
  if (String(url).includes('api.resend.com')) {
    mails.push(JSON.parse(init.body))
    senales.push(init.signal)
    return resend()
  }
  if (String(url).includes('/leads/formulario-web')) return crm()
  return new Response('', { status: 500 }) // planilla y disponibilidad del CRM: caídas
}

let ip = 0
const enviar = async (extra = {}) => {
  const r = await POST(new Request('http://sitio/api/contact', {
    method: 'POST',
    headers: { 'x-real-ip': `ip-${ip++}` },
    body: JSON.stringify({ name: 'Persona de Prueba', phone: '+54 9 379 4000000', elapsedMs: 9000, ...extra }),
  }))
  return { status: r.status, ...(await r.json()) }
}

// ---------- Formulario ----------
test('todo bien: un mail, sin advertencia ni errores', async () => {
  assert.deepEqual(await enviar(), { status: 200, ok: true })
  assert.equal(mails.length, 1)
  assert.doesNotMatch(mails[0].subject + mails[0].html, /no entró al crm/i)
  assert.deepEqual(errores, [])
})

for (const [nombre, falla] of [['clave rechazada', rechaza(401)], ['sin red', sinRed]]) {
  test(`CRM ${nombre}: el visitante ve éxito y el mail avisa que no entró al CRM`, async () => {
    crm = falla
    assert.deepEqual(await enviar(), { status: 200, ok: true })
    assert.equal(mails.length, 1)
    assert.match(mails[0].subject, /NO ENTRÓ AL CRM/)
    assert.match(mails[0].html, /no entró al CRM/)
    assert.match(mails[0].html, /Persona de Prueba/)
    assert.match(errores.join('\n'), /NO entró al CRM/)
  })
}

for (const [nombre, falla] of [['rechaza', rechaza(403)], ['sin red', sinRed]]) {
  test(`mail ${nombre}, CRM bien: el visitante ve éxito y queda el error en los logs`, async () => {
    resend = falla
    assert.deepEqual(await enviar(), { status: 200, ok: true })
    assert.match(errores.join('\n'), /mail a la oficina NO salió/)
  })
}

test('fallan las dos vías: el visitante ve que no se envió', async () => {
  resend = sinRed; crm = sinRed
  const r = await enviar()
  assert.equal(r.status, 502)
  assert.equal(r.ok, false)
  assert.equal(errores.length, 2)
})

test('teléfono: de 8 a 15 dígitos, con mensaje claro', async () => {
  for (const phone of ['4000000', '+54 9 379 4000000 0000', '(((((((((', 'llamame al 3794000000']) {
    const r = await enviar({ phone })
    assert.equal(r.status, 400, phone)
    assert.match(r.error, /característica/, phone)
  }
  assert.equal(mails.length, 0)
  for (const phone of ['379 4000000', '40000000', '0379-15-4000000', '+54 (9) 379.400.0000']) {
    assert.equal((await enviar({ phone })).status, 200, phone)
  }
})

// ---------- Mail y cron ----------
test('el envío de mail tiene tiempo máximo y nunca lanza', async () => {
  resend = sinRed
  const r = await sendAlertEmail('asunto', '<p>x</p>')
  assert.equal(r.sent, false)
  assert.match(r.reason, /sin red/)
  assert.ok(senales[0] instanceof AbortSignal)
})

const correrCron = async () => {
  const r = await cron.GET(new Request('http://sitio/api/cron', { headers: { authorization: 'Bearer prueba' } }))
  return r.status
}
for (const [nombre, falla] of [['rechaza', rechaza(403)], ['sin red', sinRed]]) {
  test(`cron con la planilla caída y mail ${nombre}: 500 y error en los logs`, async () => {
    resend = falla
    assert.equal(await correrCron(), 500)
    assert.match(errores.join('\n'), /Santa Catalina.*mail de alerta NO salió/)
  })
}
test('cron con problema y mail entregado: no registra error de aviso', async () => {
  await correrCron()
  assert.ok(mails.length > 0)
  assert.deepEqual(errores, [])
})

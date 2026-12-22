// Un lote que la planilla no confirma nunca se ofrece como disponible.
import { test, beforeEach, mock } from 'node:test'
import assert from 'node:assert/strict'

const { SANTA_CATALINA: P, BARRIO_INDEPENDENCIA: BI } = await import('@/lib/proyectos')
const lotes = await import('@/lib/lots')
const { checkSheetHealth } = await import('@/lib/sheets')

// ---------- Planilla y caché simuladas ----------
const todos = P.lotesRespaldo
let celdas, hoja, pedidos, guardado

/** CSV de una manzana: todo VENDIDO salvo lo que diga `celdas` (id → { estado, nombre }). */
function csv(mz) {
  return ['"encabezado"', ...todos.filter((l) => l.block === mz).map((l) => {
    const fila = Array(14).fill('""')
    fila[10] = `"${celdas[l.id]?.nombre ?? `LOTE ${l.lot}`}"`
    fila[12] = `"${celdas[l.id]?.estado ?? 'VENDIDO'}"`
    return fila.join(',')
  })].join('\n')
}

// Igual que unstable_cache: guarda sólo lo que no lanza; vencido, entrega lo viejo y renueva por detrás.
globalThis.__cacheDeNext = (fn, claves, { revalidate }) => async (...args) => {
  const k = JSON.stringify([claves, args])
  const g = guardado.get(k)
  const renovar = async () => {
    const v = await fn(...args)
    guardado.set(k, { v, en: Date.now() })
    return v
  }
  if (!g) return renovar()
  if (Date.now() - g.en > revalidate * 1000) renovar().catch(() => {})
  return g.v
}

globalThis.fetch = async (url) => {
  pedidos++
  return hoja(+new URL(url).searchParams.get('sheet').replace('MZ ', ''))
}
const normal = (mz) => new Response(csv(mz))
const caida = () => { throw new Error('sin red') }

mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-01-01T12:00:00Z') })
const pasan = (ms) => mock.timers.setTime(Date.now() + ms)
const MIN = 60_000, HORA = 60 * MIN

beforeEach(() => {
  pasan(HORA) // que no arrastre la pausa tras falla de la prueba anterior
  celdas = { 'M5-L3': { estado: 'DISPONIBLE' }, 'M1-L1': { estado: 'DISPONIBLE' } }
  hoja = normal; pedidos = 0; guardado = new Map()
})

const leer = async () => (lotes.getLotesConFrescura ?? (async (p) => ({ lots: await lotes.getLotes(p), enVivo: true })))(P)
const ofrecidos = (r) => r.lots.filter((l) => l.status === 'DISPONIBLE' || l.price).map((l) => l.id)
const estado = (r, id) => r.lots.find((l) => l.id === id).status

test('planilla sana: ofrece sólo lo que dice la planilla, en vivo', async () => {
  const r = await leer()
  assert.deepEqual(ofrecidos(r), ['M1-L1', 'M5-L3'])
  assert.equal(r.enVivo, true)
  assert.equal((await checkSheetHealth(P)).ok, true)
})

const FALLAS = {
  'sin red': caida,
  'Google limita (429)': () => new Response('x', { status: 429 }),
  'planilla no pública (login con 200)': () => new Response('<html>login</html>'),
}
for (const [nombre, falla] of Object.entries(FALLAS)) {
  test(`${nombre}, sin lectura previa: nada disponible, todo "consultar"`, async () => {
    hoja = falla
    const r = await leer()
    assert.deepEqual(ofrecidos(r), [])
    assert.equal(estado(r, 'M1-L1'), 'CONSULTAR')
    assert.equal(r.enVivo, false)
    assert.equal(lotes.availableBySize(r.lots)['12x30'], null) // "Consultar", no "Sin unidades"
  })
  test(`${nombre}, con lectura previa: sigue la última buena, sin decir "en vivo"`, async () => {
    await leer()
    hoja = falla
    pasan(HORA)
    const r = await leer()
    assert.deepEqual(ofrecidos(r), ['M1-L1', 'M5-L3'])
    assert.equal(r.enVivo, false)
  })
}

test('falla una sola manzana: esa queda en "consultar" y el resto sigue', async () => {
  hoja = (mz) => (mz === 5 ? new Response('', { status: 500 }) : normal(mz))
  const r = await leer()
  assert.deepEqual(ofrecidos(r), ['M1-L1'])
  assert.equal(estado(r, 'M5-L3'), 'CONSULTAR')
  assert.equal(r.enVivo, false)
})

test('la última lectura buena vence al día', async () => {
  await leer()
  hoja = caida
  pasan(25 * HORA)
  assert.deepEqual(ofrecidos(await leer()), [])
})

test('la primera visita después de un rato ve el dato nuevo, no el guardado', async () => {
  await leer()
  pasan(3 * HORA)
  celdas['M5-L3'].estado = 'VENDIDO'
  const r = await leer()
  assert.deepEqual(ofrecidos(r), ['M1-L1'])
  assert.equal(r.enVivo, true)
})

test('las visitas del mismo minuto comparten la lectura', async () => {
  await Promise.all([leer(), leer(), leer()])
  pasan(30_000)
  await leer()
  assert.equal(pedidos, 14)
})

test('tras una falla no insiste en cada visita', async () => {
  hoja = caida
  await leer()
  await leer()
  assert.equal(pedidos, 14)
  pasan(MIN)
  hoja = normal
  assert.equal((await leer()).enVivo, true)
})

for (const texto of ['DISPONIBLE - VENDIDO 12/12', 'DISPONIBLE (reservado Prueba)', 'DISPONIBLE - SEÑA', 'DISPONIBLE HASTA EL 20/12', '']) {
  test(`celda "${texto}": no se ofrece y el chequeo avisa`, async () => {
    celdas['M5-L3'].estado = texto
    assert.deepEqual(ofrecidos(await leer()), ['M1-L1'])
    const h = await checkSheetHealth(P)
    assert.equal(h.ok, false)
    if (!texto) assert.deepEqual(h.faltantes, ['M5-L3'])
    else assert.deepEqual(h.unrecognized, [{ id: 'M5-L3', value: texto }])
  })
}

test('"DISPONIBLE - INVERSOR" se sigue ofreciendo', async () => {
  celdas['M5-L3'].estado = 'DISPONIBLE - INVERSOR'
  assert.deepEqual(ofrecidos(await leer()), ['M1-L1', 'M5-L3'])
  assert.equal((await checkSheetHealth(P)).ok, true)
})

test('número repetido: no se ofrece el faltante ni el contradictorio, y el chequeo dice cuáles', async () => {
  celdas = { 'M5-L3': { nombre: 'LOTE 2', estado: 'DISPONIBLE' } } // L2 dos veces, falta L3; total 306
  const r = await leer()
  assert.deepEqual(ofrecidos(r), [])
  assert.equal(estado(r, 'M5-L2'), 'CONSULTAR')
  assert.equal(estado(r, 'M5-L3'), 'CONSULTAR')
  const h = await checkSheetHealth(P)
  assert.equal(h.totalLots, h.expectedTotal)
  assert.equal(h.ok, false)
  assert.deepEqual([h.faltantes, h.repetidos, h.sobrantes], [['M5-L3'], ['M5-L2'], []])
})

test('manzana caída: el chequeo la nombra como manzana, no lote por lote', async () => {
  hoja = (mz) => (mz === 5 ? new Response('', { status: 500 }) : normal(mz))
  const h = await checkSheetHealth(P)
  assert.equal(h.ok, false)
  assert.deepEqual([h.emptyBlocks, h.faltantes], [[5], []])
})

test('Barrio Independencia sin CRM: sigue "no comercializable"', async () => {
  globalThis.fetch = caida
  const lots = await lotes.getLotes(BI)
  assert.ok(lots.length > 0 && lots.every((l) => l.status === 'NO_COMERCIALIZABLE'))
})

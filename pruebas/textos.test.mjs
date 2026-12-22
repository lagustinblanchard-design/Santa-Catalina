// Los precios y su fecha salen de lib/proyectos/santa-catalina/contenido.ts, nunca escritos a mano en una pantalla.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'

const raiz = new URL('../', import.meta.url)
const pantallas = ['app', 'components'].flatMap((dir) =>
  readdirSync(new URL(dir, raiz), { recursive: true })
    .filter((f) => /\.tsx?$/.test(f))
    .map((f) => ({ archivo: `${dir}/${f}`, texto: readFileSync(new URL(`${dir}/${f}`, raiz), 'utf8') })))

const buscar = (re) => pantallas.flatMap(({ archivo, texto }) => (texto.match(re) ?? []).map((t) => `${archivo}: ${t}`))

test('ninguna pantalla tiene un importe en dólares escrito a mano', () => {
  assert.ok(pantallas.length > 20)
  assert.deepEqual(buscar(/(USD|U\$S)\s*\d[\d.]*/g), [])
})

test('ninguna pantalla tiene escrita a mano la fecha de los precios', () => {
  assert.deepEqual(buscar(/precios (actualizados|vigentes)[^{<\n]*\d+/gi), [])
})

test('"Desde USD" es el precio de lista más bajo', async () => {
  const { PRECIO_DESDE_USD, PRECIOS_AL, PRICES } = await import('@/lib/data')
  const lista = Object.values(PRICES).map((p) => p.cashUSD)
  assert.ok(lista.includes(PRECIO_DESDE_USD))
  assert.ok(lista.every((p) => p >= PRECIO_DESDE_USD))
  assert.match(PRECIOS_AL, /^\d{2}\/\d{2}\/\d{4}$/)
})

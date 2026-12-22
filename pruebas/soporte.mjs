// Permite importar los .ts del sitio desde las pruebas con Node solo (>= 22.18), sin instalar nada:
// resuelve '@/', las rutas sin extensión y los .json. Correr con: npm test
import { registerHooks } from 'node:module'
import { existsSync, statSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'
import path from 'node:path'

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
// Fuera de Next no hay caché: por defecto se llama directo; cada prueba puede simular la suya.
globalThis.__cacheDeNext = (fn) => fn
const NEXT_CACHE = 'data:text/javascript,export const unstable_cache = (...a) => globalThis.__cacheDeNext(...a)'

registerHooks({
  resolve(ruta, ctx, sigue) {
    if (ruta === 'next/cache') return { url: NEXT_CACHE, shortCircuit: true, format: 'module' }
    if ((ruta.startsWith('@/') || ruta.startsWith('.')) && ctx.parentURL?.startsWith('file:')) {
      const base = ruta.startsWith('@/')
        ? path.join(raiz, ruta.slice(2))
        : path.resolve(path.dirname(fileURLToPath(ctx.parentURL)), ruta)
      for (const fin of ['', '.ts', '.tsx', '/index.ts']) {
        if (existsSync(base + fin) && statSync(base + fin).isFile()) {
          const json = base.endsWith('.json')
          return {
            url: pathToFileURL(base + fin).href,
            shortCircuit: true,
            ...(json ? { format: 'json', importAttributes: { type: 'json' } } : {}),
          }
        }
      }
    }
    return sigue(ruta, ctx)
  },
})

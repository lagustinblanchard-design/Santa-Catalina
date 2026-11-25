import sharp from 'sharp'
import { enumeratePostPositions } from './geometry.mjs'
import { planToImg } from './project.mjs'

const SRC = process.argv[2]
const OUT = process.argv[3]

// Modelo de altura de poste: proporcionalidad directa con la posición vertical en
// la imagen, calibrada contra un poste real medido con precisión (mástil completo
// base->luminaria ≈160px a y≈2150, ver pole-tight.png). Aproximación simple pero
// visualmente consistente — los intentos de derivar metros reales via homografía
// o ancho de avenida dieron alturas absurdas (60-90m), descartados.
const POLE_SCALE = 160 / 2150
function poleHeightPx(py) {
  return POLE_SCALE * py
}

// Dirección de sombra estimada contra las sombras reales de árboles/postes en la
// foto (tarde, sol alto-derecha): hacia abajo y levemente a la derecha en imagen.
// Acortada a propósito — con 114 postes, sombras largas satura visualmente los
// cruces donde varias calles largas convergen casi de frente a cámara.
const SHADOW_DX = 0.35
const SHADOW_DY = 1.0
const SHADOW_LEN_FACTOR = 0.5
const shadowNorm = Math.hypot(SHADOW_DX, SHADOW_DY)

const posts = enumeratePostPositions()

// Proyectar todos los postes primero. En los tramos "larga" vistos casi de punta
// (cerca de la cámara, corredores que corren en profundidad), el escorzo hace que
// postes plan-equiespaciados caigan casi en el mismo píxel — ahí NO hay que
// dibujar 6 postes superpuestos formando un bloque negro; se fusionan los que
// caen a menos de un radio (proporcional a la altura local) del ya dibujado más
// cercano, priorizando los más próximos a cámara (mayor py = más adelante).
const projected = posts
  .map((post) => {
    const [px, py] = planToImg(post.x, post.y)
    return { px, py, h: poleHeightPx(py) }
  })
  .sort((a, b) => b.py - a.py)

const kept = []
for (const p of projected) {
  const mergeRadius = p.h * 0.45
  const tooClose = kept.some((k) => Math.hypot(k.px - p.px, k.py - p.py) < mergeRadius)
  if (!tooClose) kept.push(p)
}

let shapes = ''
for (const { px, py, h } of kept) {
  const mastW = Math.max(1.0, h * 0.018)
  const armLen = h * 0.32
  const armDir = Math.round(px + py) % 2 === 0 ? 1 : -1 // alterna lado para variar look

  const topX = px
  const topY = py - h
  const armX = topX + armDir * armLen
  const armY = topY + h * 0.05

  const shX = (SHADOW_DX / shadowNorm) * h * SHADOW_LEN_FACTOR
  const shY = (SHADOW_DY / shadowNorm) * h * SHADOW_LEN_FACTOR

  shapes += `
    <line x1="${px}" y1="${py}" x2="${px + shX}" y2="${py + shY}"
          stroke="black" stroke-opacity="0.15" stroke-width="${mastW * 1.5}" stroke-linecap="round"/>
    <line x1="${px}" y1="${py}" x2="${topX}" y2="${topY}"
          stroke="#5a5a56" stroke-width="${mastW}" stroke-linecap="round"/>
    <line x1="${topX}" y1="${topY}" x2="${armX}" y2="${armY}"
          stroke="#5a5a56" stroke-width="${mastW * 0.85}" stroke-linecap="round"/>
    <ellipse cx="${armX}" cy="${armY}" rx="${h * 0.05}" ry="${h * 0.028}" fill="#2e2e2c"/>
  `
}

const meta = await sharp(SRC).metadata()
const svg = `<svg width="${meta.width}" height="${meta.height}" xmlns="http://www.w3.org/2000/svg">${shapes}</svg>`

await sharp(SRC)
  .composite([{ input: Buffer.from(svg), top: 0, left: 0 }])
  .png()
  .toFile(OUT)

console.log(`Postes generados: ${posts.length}, dibujados tras fusión: ${kept.length}`)
console.log(`Guardado en ${OUT}`)

import sharp from 'sharp'
import { enumerateSegments, enumeratePostPositions } from './geometry.mjs'
import { CALIB_IMG } from './calib.mjs'
import { planToImg } from './project.mjs'

const SRC = process.argv[2]
const OUT = process.argv[3]

const segments = enumerateSegments()
const posts = enumeratePostPositions()

let lines = ''
let labels = ''
for (const seg of segments) {
  const color = seg.type === 'corta' ? '#00e5ff' : (seg.atypical ? '#ffaa00' : '#ff00d0')
  let p0, p1, plan0, plan1
  if (seg.type === 'corta') {
    p0 = planToImg(seg.x0, seg.y); plan0 = [seg.x0, seg.y]
    p1 = planToImg(seg.x1, seg.y); plan1 = [seg.x1, seg.y]
  } else {
    p0 = planToImg(seg.x, seg.y0); plan0 = [seg.x, seg.y0]
    p1 = planToImg(seg.x, seg.y1); plan1 = [seg.x, seg.y1]
  }
  lines += `<line x1="${p0[0]}" y1="${p0[1]}" x2="${p1[0]}" y2="${p1[1]}" stroke="${color}" stroke-width="4" stroke-opacity="0.85"/>\n`
  if (process.env.DEBUG_LABELS) {
    labels += `<text x="${p0[0]+10}" y="${p0[1]-10}" font-size="26" fill="yellow" stroke="black" stroke-width="0.5">${plan0[0]},${plan0[1]}</text>\n`
    labels += `<text x="${p1[0]+10}" y="${p1[1]-10}" font-size="26" fill="yellow" stroke="black" stroke-width="0.5">${plan1[0]},${plan1[1]}</text>\n`
  }
}

let dots = ''
for (const post of posts) {
  const [px, py] = planToImg(post.x, post.y)
  const color = post.segType === 'corta' ? '#00e5ff' : (post.atypical ? '#ffaa00' : '#ff00d0')
  dots += `<circle cx="${px}" cy="${py}" r="9" fill="${color}" stroke="black" stroke-width="1.5"/>\n`
}

// Marcar también las 4 esquinas usadas para la homografía, para verificar el ajuste.
let cornerMarks = ''
for (const [cx, cy] of CALIB_IMG) {
  cornerMarks += `<circle cx="${cx}" cy="${cy}" r="16" fill="none" stroke="lime" stroke-width="4"/>\n`
}

const meta = await sharp(SRC).metadata()
const svg = `<svg width="${meta.width}" height="${meta.height}" xmlns="http://www.w3.org/2000/svg">
${lines}
${dots}
${cornerMarks}
${labels}
</svg>`

await sharp(SRC)
  .composite([{ input: Buffer.from(svg), top: 0, left: 0 }])
  .png()
  .toFile(OUT)

console.log(`Segmentos: ${segments.length} (cortas=${segments.filter(s=>s.type==='corta').length}, largas=${segments.filter(s=>s.type==='larga').length})`)
console.log(`Postes totales (sin dedup): ${posts.length}`)
console.log(`Guardado en ${OUT}`)

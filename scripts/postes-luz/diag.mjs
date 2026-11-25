import sharp from 'sharp'
import { enumeratePostPositions } from './geometry.mjs'
import { planToImg } from './project.mjs'

const SRC = process.argv[2]
const OUT = process.argv[3]

const posts = enumeratePostPositions()
let dots = ''
for (const post of posts) {
  const [px,py] = planToImg(post.x, post.y)
  dots += `<circle cx="${px}" cy="${py}" r="10" fill="none" stroke="yellow" stroke-width="3"/>\n`
}
const meta = await sharp(SRC).metadata()
const svg = `<svg width="${meta.width}" height="${meta.height}" xmlns="http://www.w3.org/2000/svg">${dots}</svg>`
await sharp(SRC).composite([{input: Buffer.from(svg), top:0, left:0}]).png().toFile(OUT)
console.log('ok')

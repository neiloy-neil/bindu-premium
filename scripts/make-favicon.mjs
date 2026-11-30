import sharp from 'sharp'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const src = path.join(root, 'public/brand/logo-mark.png')
const sizes = [16, 32, 48]

const pngs = []
for (const s of sizes) {
  const buf = await sharp(src)
    .resize(s, s, { fit: 'contain', background: { r: 255, g: 255, b: 255, alpha: 1 } })
    .png()
    .toBuffer()
  const meta = await sharp(buf).metadata()
  if (meta.width !== s || meta.height !== s) throw new Error(`size mismatch for ${s}`)
  pngs.push({ s, buf })
}

const header = Buffer.alloc(6)
header.writeUInt16LE(0, 0)
header.writeUInt16LE(1, 2)
header.writeUInt16LE(pngs.length, 4)

let offset = 6 + 16 * pngs.length
const entries = pngs.map(({ s, buf }) => {
  const e = Buffer.alloc(16)
  e.writeUInt8(s, 0)
  e.writeUInt8(s, 1)
  e.writeUInt8(0, 2)
  e.writeUInt8(0, 3)
  e.writeUInt16LE(1, 4)
  e.writeUInt16LE(32, 6)
  e.writeUInt32LE(buf.length, 8)
  e.writeUInt32LE(offset, 12)
  offset += buf.length
  return e
})

fs.writeFileSync(path.join(root, 'app/favicon.ico'), Buffer.concat([header, ...entries, ...pngs.map((p) => p.buf)]))
console.log('favicon.ico written:', fs.statSync(path.join(root, 'app/favicon.ico')).size, 'bytes')

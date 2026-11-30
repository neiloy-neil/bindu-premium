import sharp from 'sharp'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const SRC = process.argv[2]
if (!SRC) {
  console.error('Usage: node scripts/optimize-photoshoot.mjs "<path to BEST PICKS folder>"')
  process.exit(1)
}
const OUT = path.resolve(__dirname, '../public/photoshoot')

const CATEGORIES = {
  '00 Hero Picks (Ads & Covers)': { slug: 'hero', label: 'Hero', max: 2400 },
  '01 Blazers': { slug: 'blazers', label: 'Blazers', max: 1600 },
  '02 Jackets (Leather-Denim-Bomber)': { slug: 'jackets', label: 'Jackets', max: 1600 },
  '03 Puffer Jackets & Vests': { slug: 'puffers', label: 'Puffers & Vests', max: 1600 },
  '04 Sweatshirts': { slug: 'sweatshirts', label: 'Sweatshirts', max: 1600 },
  '05 Tracksuits & Co-ord Sets': { slug: 'tracksuits-co-ords', label: 'Tracksuits & Co-ords', max: 1600 },
  '06 Hoodies': { slug: 'hoodies', label: 'Hoodies', max: 1600 },
  '07 Sweaters (Knit)': { slug: 'sweaters', label: 'Sweaters', max: 1600 },
}

const titleCase = (s) => s.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()).replace(/\bAnd\b/g, 'and')

fs.rmSync(OUT, { recursive: true, force: true })
const manifest = { generatedAt: new Date().toISOString(), categories: {} }
let inBytes = 0
let outBytes = 0
let count = 0

for (const [folder, cfg] of Object.entries(CATEGORIES)) {
  const dir = path.join(SRC, folder)
  if (!fs.existsSync(dir)) { console.warn('missing folder:', folder); continue }
  fs.mkdirSync(path.join(OUT, cfg.slug), { recursive: true })
  const items = []
  for (const file of fs.readdirSync(dir).filter((f) => /\.(jpe?g|png)$/i.test(f)).sort()) {
    const m = file.match(/^(\d+)_(.+?)_\((\d+)\)\.\w+$/)
    const key = m ? m[2] : file.replace(/\.\w+$/, '')
    const shot = m ? m[3] : String(items.length + 1)
    const outName = `${key.toLowerCase()}-${shot}.webp`
    const src = path.join(dir, file)
    const info = await sharp(src)
      .rotate()
      .resize({ width: cfg.max, height: cfg.max, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 80, effort: 5 })
      .toFile(path.join(OUT, cfg.slug, outName))
    inBytes += fs.statSync(src).size
    outBytes += info.size
    count++
    items.push({
      file: `/photoshoot/${cfg.slug}/${outName}`,
      key,
      name: titleCase(key),
      isGroup: /^group/i.test(key),
      width: info.width,
      height: info.height,
    })
  }
  manifest.categories[cfg.slug] = { label: cfg.label, items }
  console.log(`${cfg.slug.padEnd(20)} ${String(items.length).padStart(3)} images`)
}

fs.writeFileSync(path.join(OUT, 'manifest.json'), JSON.stringify(manifest, null, 2))
const mb = (b) => (b / 1024 / 1024).toFixed(1)
console.log(`\n${count} images: ${mb(inBytes)} MB -> ${mb(outBytes)} MB (${((1 - outBytes / inBytes) * 100).toFixed(0)}% smaller)`)

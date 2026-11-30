import pg from 'pg'
import crypto from 'crypto'
import { readFileSync } from 'fs'
import { resolve, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const DRY = process.argv.includes('--dry')

for (const line of readFileSync(resolve(__dirname, '../.env.local'), 'utf8').split('\n')) {
  const m = line.match(/^([^#=]+)=(.*)$/)
  if (m) process.env[m[1].trim()] = m[2].trim().replace(/^["']|["']$/g, '')
}

const manifest = JSON.parse(readFileSync(resolve(__dirname, '../public/photoshoot/manifest.json'), 'utf8'))

// slug -> display name, product noun appended unless the name already carries one
const CATEGORIES = {
  blazers: { name: 'Blazers', noun: 'Blazer', has: /blazer/i },
  jackets: { name: 'Jackets', noun: 'Jacket', has: /jacket|shacket/i },
  puffers: { name: 'Puffers & Vests', noun: 'Puffer', has: /puffer|vest/i },
  sweatshirts: { name: 'Sweatshirts', noun: 'Sweatshirt', has: /sweatshirt/i },
  'tracksuits-co-ords': { name: 'Tracksuits & Co-ords', noun: 'Tracksuit Set', has: /tracksuit|co-?ord/i },
  hoodies: { name: 'Hoodies', noun: 'Hoodie', has: /hoodie/i },
  sweaters: { name: 'Sweaters', noun: 'Sweater', has: /sweater/i },
}

const cuid = () => 'c' + crypto.randomBytes(12).toString('hex')
const slugify = (s) => s.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

const db = new pg.Client({ connectionString: process.env.DATABASE_URL })
await db.connect()

const { rows: maxRow } = await db.query('SELECT COALESCE(MAX("sortOrder"), 0) AS m FROM categories')
let sortOrder = Number(maxRow[0].m)

const stats = { catNew: 0, catSkip: 0, prodNew: 0, prodSkip: 0, imgNew: 0 }

try {
  await db.query('BEGIN')

  for (const [slug, cfg] of Object.entries(CATEGORIES)) {
    const cat = manifest.categories[slug]
    if (!cat) { console.warn('manifest missing category:', slug); continue }
    sortOrder += 1

    const image = (cat.items.find((i) => i.isGroup) ?? cat.items[0]).file
    let { rows } = await db.query('SELECT id FROM categories WHERE slug = $1', [slug])
    let categoryId
    if (rows.length) {
      categoryId = rows[0].id
      stats.catSkip++
      console.log(`category exists, untouched: ${slug}`)
    } else {
      categoryId = cuid()
      stats.catNew++
      console.log(`category + ${cfg.name} (${slug}) image=${image} sortOrder=${sortOrder}`)
      if (!DRY) {
        // hidden from navbar/homepage until real products are published
        await db.query(
          `INSERT INTO categories (id, name, slug, description, image, "isActive", "sortOrder", "showOnNavbar", "showOnHomepage")
           VALUES ($1,$2,$3,$4,$5,true,$6,false,false)`,
          [categoryId, cfg.name, slug, `Bindu Premium Winter Collection 26/27 — ${cfg.name}.`, image, sortOrder]
        )
      }
    }

    const byKey = new Map()
    for (const it of cat.items) {
      if (it.isGroup) continue
      if (!byKey.has(it.key)) byKey.set(it.key, [])
      byKey.get(it.key).push(it)
    }

    for (const [, items] of byKey) {
      const base = items[0].name
      const name = cfg.has.test(base) ? base : `${base} ${cfg.noun}`
      const pslug = `${slugify(name)}-winter-26-27`
      const { rows: ex } = await db.query('SELECT id FROM products WHERE slug = $1', [pslug])
      if (ex.length) { stats.prodSkip++; console.log(`  product exists, untouched: ${pslug}`); continue }

      stats.prodNew++
      stats.imgNew += items.length
      console.log(`  product + ${name} [${pslug}] draft, price=0, ${items.length} image(s)`)
      if (DRY) continue

      const productId = cuid()
      await db.query(
        `INSERT INTO products (id, name, slug, description, price, "categoryId", tags, "isActive", "updatedAt")
         VALUES ($1,$2,$3,$4,0,$5,$6,false,NOW())`,
        [productId, name, pslug, 'Part of the Bindu Premium Winter Collection 26/27.', categoryId, 'winter-26-27']
      )
      let pos = 0
      for (const it of items) {
        await db.query(
          `INSERT INTO product_images (id, "productId", url, alt, "sortOrder") VALUES ($1,$2,$3,$4,$5)`,
          [cuid(), productId, it.file, `${base} — Bindu Premium Winter 26/27`, pos++]
        )
      }
    }
  }

  await db.query(DRY ? 'ROLLBACK' : 'COMMIT')
} catch (e) {
  await db.query('ROLLBACK')
  console.error('Failed, rolled back:', e.message)
  await db.end()
  process.exit(1)
}

console.log(`\n${DRY ? '[DRY RUN] would create' : 'Created'}: ${stats.catNew} categories (${stats.catSkip} existed), ${stats.prodNew} draft products (${stats.prodSkip} existed), ${stats.imgNew} images`)
await db.end()

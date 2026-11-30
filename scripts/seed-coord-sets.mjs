import pg from 'pg'
import crypto from 'crypto'
import { readFileSync } from 'fs'
import { resolve, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
for (const line of readFileSync(resolve(__dirname, '../.env.local'), 'utf8').split('\n')) {
  const m = line.match(/^([^#=]+)=(.*)$/)
  if (m) process.env[m[1].trim()] = m[2].trim().replace(/^["']|["']$/g, '')
}

const DRY = process.argv.includes('--dry')
const PRICES = {
  Top: 1390,
  Bottom: 1790,
  'Full Set': Number(process.env.FULL_SET_PRICE || 3290),
}
const SIZES = ['M', 'L', 'XL', 'XXL']
const STOCK = process.env.STOCK !== undefined ? Number(process.env.STOCK) : null
const PUBLISH = process.env.PUBLISH === '1'
const COLOURS = [
  { name: 'Black', hex: '#111111', from: 'black-tracksuit-set-winter-26-27' },
  { name: 'Camel', hex: '#C19A6B', from: 'camel-tracksuit-set-winter-26-27' },
  { name: 'White', hex: '#FFFFFF', from: 'white-tracksuit-set-winter-26-27' },
]

const cuid = () => 'c' + crypto.randomBytes(12).toString('hex')
const db = new pg.Client({ connectionString: process.env.DATABASE_URL })
await db.connect()

for (const c of COLOURS) {
  const slug = `${c.name.toLowerCase()}-co-ord-set-winter-26-27`
  const name = `${c.name} Co-ord Set`
  const found = await db.query(`SELECT id FROM products WHERE slug = $1 OR slug = $2 LIMIT 1`, [c.from, slug])
  if (!found.rows.length) {
    console.log(`- ${name}: draft not found, skipping`)
    continue
  }
  const productId = found.rows[0].id
  console.log(`${DRY ? '[dry] ' : ''}${name} (${productId})`)

  if (!DRY) {
    await db.query(
      `UPDATE products SET name = $1, slug = $2, price = $3, description = $4, "updatedAt" = NOW() WHERE id = $5`,
      [
        name,
        slug,
        PRICES.Top,
        'Matching top and bottom from the Winter Collection 26/27. Buy the full set, or just the top or the bottom.',
        productId,
      ]
    )
  }

  for (const [piece, price] of Object.entries(PRICES)) {
    for (const size of SIZES) {
      const sku = `BP-${c.name.toUpperCase()}-COORD-${piece.replace(/\s/g, '').toUpperCase()}-${size}`
      console.log(`   ${piece.padEnd(8)} ${size.padEnd(4)} ৳${price}  ${sku}`)
      if (DRY) continue
      await db.query(
        `INSERT INTO product_variants (id, "productId", size, color, "colorHex", sku, stock, price)
         VALUES ($1, $2, $3, $4, $5, $6, $8, $7)
         ON CONFLICT (sku) DO UPDATE SET price = EXCLUDED.price, "colorHex" = EXCLUDED."colorHex"${STOCK !== null ? ', stock = EXCLUDED.stock' : ''}`,
        [cuid(), productId, `${piece} · ${size}`, c.name, c.hex, sku, price, STOCK ?? 0]
      )
    }
  }
}

if (!DRY && PUBLISH) {
  await db.query(`UPDATE products SET "isActive" = true, "updatedAt" = NOW() WHERE slug LIKE '%-co-ord-set-winter-26-27'`)
}

if (!DRY) {
  const v = await db.query(
    `SELECT p.name, p."isActive", count(*) AS variants, min(v.stock) AS min_stock, max(v.stock) AS max_stock, min(v.price) AS min_price, max(v.price) AS max_price
       FROM products p JOIN product_variants v ON v."productId" = p.id
      WHERE p.slug LIKE '%co-ord-set-winter-26-27' GROUP BY p.name, p."isActive" ORDER BY p.name`
  )
  console.table(v.rows)
}
await db.end()

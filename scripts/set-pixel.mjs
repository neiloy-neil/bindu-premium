import pg from 'pg'
import { readFileSync } from 'fs'
import { resolve, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const env = readFileSync(resolve(__dirname, '../.env.local'), 'utf8')
for (const line of env.split('\n')) {
  const m = line.match(/^([^#=]+)=(.*)$/)
  if (m) process.env[m[1].trim()] = m[2].trim().replace(/^["']|["']$/g, '')
}

const PIXEL_ID = process.env.META_PIXEL_ID
if (!/^\d{10,20}$/.test(PIXEL_ID || '')) {
  console.error('Set META_PIXEL_ID to the numeric Meta Pixel ID, e.g. $env:META_PIXEL_ID="1234567890123456"')
  process.exit(1)
}

const db = new pg.Client({ connectionString: process.env.DATABASE_URL })
await db.connect()

const before = await db.query(`SELECT value FROM settings WHERE key = 'meta_pixel_id'`)
await db.query(
  `INSERT INTO settings (id, key, value)
   VALUES (gen_random_uuid(), 'meta_pixel_id', $1)
   ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`,
  [PIXEL_ID]
)
console.log(`meta_pixel_id: ${before.rows[0]?.value ?? '(none)'} -> ${PIXEL_ID}`)

await db.end()

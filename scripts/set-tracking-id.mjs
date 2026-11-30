import pg from 'pg'
import { readFileSync } from 'fs'
import { resolve, dirname } from 'path'
import { fileURLToPath } from 'url'

const RULES = {
  ga4_id: /^G-[A-Z0-9]{6,12}$/,
  meta_pixel_id: /^\d{10,20}$/,
  clarity_id: /^[a-z0-9]{8,12}$/i,
}

const key = process.env.SETTING_KEY
const value = (process.env.SETTING_VALUE || '').trim()
if (!RULES[key] || !RULES[key].test(value)) {
  console.error(`Set SETTING_KEY (${Object.keys(RULES).join(' | ')}) and a valid SETTING_VALUE.`)
  process.exit(1)
}

const __dirname = dirname(fileURLToPath(import.meta.url))
for (const line of readFileSync(resolve(__dirname, '../.env.local'), 'utf8').split('\n')) {
  const m = line.match(/^([^#=]+)=(.*)$/)
  if (m) process.env[m[1].trim()] = m[2].trim().replace(/^["']|["']$/g, '')
}

const db = new pg.Client({ connectionString: process.env.DATABASE_URL })
await db.connect()
const before = await db.query(`SELECT value FROM settings WHERE key = $1`, [key])
await db.query(
  `INSERT INTO settings (id, key, value) VALUES (gen_random_uuid(), $1, $2)
   ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`,
  [key, value]
)
console.log(`${key}: ${before.rows[0]?.value ?? '(none)'} -> ${value}`)
await db.end()

import { readFileSync } from 'fs'
import { resolve, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
for (const line of readFileSync(resolve(__dirname, '../.env.local'), 'utf8').split('\n')) {
  const m = line.match(/^([^#=]+)=(.*)$/)
  if (m) process.env[m[1].trim()] = m[2].trim().replace(/^["']|["']$/g, '')
}

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY
const EMAIL = process.env.ADMIN_EMAIL || 'bindupremium.bd@gmail.com'
const PASSWORD = process.env.NEW_ADMIN_PASSWORD

if (!PASSWORD || PASSWORD.length < 12) {
  console.error('Set NEW_ADMIN_PASSWORD (at least 12 characters) in your shell first.')
  process.exit(1)
}

const headers = { 'Content-Type': 'application/json', apikey: KEY, Authorization: `Bearer ${KEY}` }

const list = await (await fetch(`${URL}/auth/v1/admin/users?per_page=1000`, { headers })).json()
const user = list.users?.find((u) => u.email === EMAIL)
if (!user) {
  console.error(`No Supabase user found for ${EMAIL}. Run scripts/create-admin.mjs first.`)
  process.exit(1)
}

const res = await fetch(`${URL}/auth/v1/admin/users/${user.id}`, {
  method: 'PUT',
  headers,
  body: JSON.stringify({ password: PASSWORD, email_confirm: true }),
})
if (!res.ok) {
  console.error('Failed:', JSON.stringify(await res.json()))
  process.exit(1)
}
console.log(`Password updated for ${EMAIL}. Log in at /login, then open /admin.`)

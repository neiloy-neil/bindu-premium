import * as webpush from "web-push"
import prisma from "@/lib/prisma"

/**
 * Browser push for admin devices. VAPID keys live in Settings (vapid_public_key / vapid_private_key) and are
 * generated automatically the first time they are needed, so nothing has to be added to Vercel env.
 */
async function getVapid(): Promise<{ publicKey: string; privateKey: string }> {
  const rows = await prisma.setting.findMany({ where: { key: { in: ["vapid_public_key", "vapid_private_key"] } } })
  const map = Object.fromEntries(rows.map((r) => [r.key, r.value]))
  if (map.vapid_public_key && map.vapid_private_key) return { publicKey: map.vapid_public_key, privateKey: map.vapid_private_key }
  const keys = webpush.generateVAPIDKeys()
  for (const [key, value] of [["vapid_public_key", keys.publicKey], ["vapid_private_key", keys.privateKey]] as const) {
    await prisma.setting.upsert({ where: { key }, update: { value }, create: { key, value } })
  }
  return keys
}

export async function getVapidPublicKey(): Promise<string> {
  return (await getVapid()).publicKey
}

export type PushPayload = { title: string; body: string; url?: string; tag?: string }

/** Sends a push to every subscribed admin device. Never throws; dead subscriptions are removed. */
export async function sendPushToAdmins(payload: PushPayload): Promise<number> {
  try {
    const subs = await prisma.pushSubscription.findMany()
    if (!subs.length) return 0
    const { publicKey, privateKey } = await getVapid()
    webpush.setVapidDetails("mailto:support@bindupremium.com", publicKey, privateKey)
    let sent = 0
    await Promise.all(
      subs.map(async (s) => {
        try {
          await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(payload))
          sent++
        } catch (err: any) {
          if (err?.statusCode === 404 || err?.statusCode === 410) {
            await prisma.pushSubscription.delete({ where: { id: s.id } }).catch(() => {})
          }
        }
      })
    )
    return sent
  } catch (err) {
    console.error("sendPushToAdmins failed", err)
    return 0
  }
}

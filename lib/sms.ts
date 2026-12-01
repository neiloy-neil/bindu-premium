import prisma from "@/lib/prisma"
import { APP_URL } from "@/lib/appUrl"

// Short site address for use inside texts, e.g. "www.bindupremium.com"
const SITE = APP_URL.replace(/^https?:\/\//i, "").replace(/\/+$/, "")

export const smsTemplates = {
  orderConfirmed: (orderNumber: string, total: number) =>
    `BINDU PREMIUM: Your order ${orderNumber} is confirmed! Total: ৳${total}. Track: ${SITE}/track`,
  orderShipped: (orderNumber: string, tracking: string) =>
    `BINDU PREMIUM: Order ${orderNumber} shipped! Tracking: ${tracking}`,
  orderDelivered: (orderNumber: string) =>
    `BINDU PREMIUM: Order ${orderNumber} delivered! Hope you love it. Review: ${SITE}`,
  orderCancelled: (orderNumber: string) =>
    `BINDU PREMIUM: Order ${orderNumber} cancelled. Questions? ${SITE}/contact`,
}

export type SmsProvider = "console" | "twilio" | "sslwireless"

export type SmsConfig = {
  provider: SmsProvider
  /** Twilio auth token, or SSL Wireless api_token */
  apiKey: string
  /** Twilio account SID */
  accountSid: string
  /** Twilio "From" number, or SSL Wireless sender ID (sid) */
  senderId: string
}

const SETTING_KEYS = ["sms_provider", "sms_api_key", "sms_account_sid", "sms_sender_id"]

/**
 * SMS credentials are managed in Admin > Settings > Shipping & Tax > SMS (Setting table).
 * Environment variables are only a fallback for older deployments.
 */
export async function getSmsConfig(): Promise<SmsConfig> {
  let map: Record<string, string> = {}
  try {
    const rows = await prisma.setting.findMany({ where: { key: { in: SETTING_KEYS } } })
    map = Object.fromEntries(rows.map((r) => [r.key, r.value]))
  } catch {
    // fall back to env
  }
  const rawProvider = (map.sms_provider || process.env.SMS_PROVIDER || "console").trim().toLowerCase()
  const provider: SmsProvider = rawProvider === "twilio" || rawProvider === "sslwireless" ? rawProvider : "console"
  return {
    provider,
    apiKey: (map.sms_api_key || (provider === "twilio" ? process.env.TWILIO_AUTH_TOKEN : process.env.SSL_SMS_TOKEN) || "").trim(),
    accountSid: (map.sms_account_sid || process.env.TWILIO_ACCOUNT_SID || "").trim(),
    senderId: (map.sms_sender_id || (provider === "twilio" ? process.env.TWILIO_PHONE_NUMBER : process.env.SSL_SMS_SID) || "").trim(),
  }
}

export type SmsResult = { ok: boolean; provider: SmsProvider; error?: string }

export async function sendSms(phone: string, message: string, event: string): Promise<SmsResult> {
  const cfg = await getSmsConfig()
  let result: SmsResult = { ok: true, provider: cfg.provider }

  try {
    if (cfg.provider === "console") {
      console.log(`[SMS] (console provider, nothing sent) To: ${phone} | ${message}`)
    } else if (cfg.provider === "twilio") {
      if (!cfg.accountSid || !cfg.apiKey || !cfg.senderId) {
        result = { ok: false, provider: cfg.provider, error: "Twilio account SID, auth token and sender number are not all saved in Settings." }
      } else {
        const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${cfg.accountSid}/Messages.json`, {
          method: "POST",
          headers: {
            Authorization: `Basic ${Buffer.from(`${cfg.accountSid}:${cfg.apiKey}`).toString("base64")}`,
            "Content-Type": "application/x-www-form-urlencoded",
          },
          body: new URLSearchParams({ To: phone, From: cfg.senderId, Body: message }),
        })
        if (!res.ok) {
          const text = await res.text()
          console.error("[SMS] Twilio error:", text)
          result = { ok: false, provider: cfg.provider, error: `Twilio rejected the message (HTTP ${res.status}).` }
        }
      }
    } else if (cfg.provider === "sslwireless") {
      if (!cfg.apiKey || !cfg.senderId) {
        result = { ok: false, provider: cfg.provider, error: "SSL Wireless API token and sender ID are not both saved in Settings." }
      } else {
        const res = await fetch("https://core.ssl.com.bd/smsapi", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            api_token: cfg.apiKey,
            sid: cfg.senderId,
            msisdn: phone,
            sms: message,
            csmsid: `BINDU_${Date.now()}`,
          }),
        })
        if (!res.ok) {
          const text = await res.text()
          console.error("[SMS] SSL Wireless error:", text)
          result = { ok: false, provider: cfg.provider, error: `SSL Wireless rejected the message (HTTP ${res.status}).` }
        }
      }
    }
  } catch (err: any) {
    console.error("[SMS] send failed:", err)
    result = { ok: false, provider: cfg.provider, error: err?.message || "Could not reach the SMS provider." }
  }

  // Log to DB (fire and forget)
  prisma.smsLog.create({ data: { phone, message, event, provider: cfg.provider } }).catch(() => {})

  return result
}

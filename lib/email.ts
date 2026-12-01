import { APP_URL } from "@/lib/appUrl"
import { dhakaYear } from "@/lib/dhaka"
import nodemailer from "nodemailer"
import prisma from "@/lib/prisma"

const BRAND_NAME = "Bindu Premium"
const DEFAULT_SITE_URL = "https://www.bindupremium.com"
const DEFAULT_FROM_EMAIL = "noreply@bindupremium.com"

// ---------------------------------------------------------------------------
// Transport — Setting table first (Admin → Settings), then env vars.
// Provider order: custom SMTP → Brevo transactional API → Resend SMTP relay.
// ---------------------------------------------------------------------------

async function getSmtpConfig() {
  const keys = ["smtp_host", "smtp_port", "smtp_secure", "smtp_user", "smtp_pass"]
  const rows = await prisma.setting.findMany({ where: { key: { in: keys } } }).catch(() => [])
  const s = Object.fromEntries(rows.map((r) => [r.key, r.value]))
  return {
    smtp_host: s.smtp_host || process.env.SMTP_HOST || "",
    smtp_port: s.smtp_port || process.env.SMTP_PORT || "587",
    smtp_secure: s.smtp_secure || process.env.SMTP_SECURE || "false",
    smtp_user: s.smtp_user || process.env.SMTP_USER || "",
    smtp_pass: s.smtp_pass || process.env.SMTP_PASS || "",
  }
}

async function getSenderMeta(smtpUser = "") {
  const rows = await prisma.setting.findMany({
    where: { key: { in: ["smtp_from_name", "smtp_from_email", "store_name", "support_email"] } },
  }).catch(() => [])
  const s = Object.fromEntries(rows.map((r) => [r.key, r.value]))
  return {
    name: s.smtp_from_name || process.env.SMTP_FROM_NAME || s.store_name || process.env.FROM_NAME || BRAND_NAME,
    // The SMTP login is a safe sender (same account → avoids sender-mismatch rejection)
    email:
      s.smtp_from_email ||
      process.env.SMTP_FROM_EMAIL ||
      (smtpUser.includes("@") ? smtpUser : "") ||
      s.support_email ||
      process.env.BREVO_FROM_EMAIL ||
      process.env.FROM_EMAIL ||
      DEFAULT_FROM_EMAIL,
  }
}

async function sendMail(to: string, subject: string, html: string) {
  const smtp = await getSmtpConfig()
  const sender = await getSenderMeta(smtp.smtp_user)
  const from = `${sender.name} <${sender.email}>`

  try {
    // 1. Custom SMTP
    if (smtp.smtp_host && smtp.smtp_user && smtp.smtp_pass) {
      const transport = nodemailer.createTransport({
        host: smtp.smtp_host,
        port: Number(smtp.smtp_port || 587),
        secure: smtp.smtp_secure === "true",
        auth: { user: smtp.smtp_user, pass: smtp.smtp_pass },
      })
      await transport.sendMail({ from, to, subject, html })
      console.log(`[email] sent "${subject}" → ${to} (smtp, from: ${from})`)
      return
    }

    // 2. Brevo Transactional Email API
    if (process.env.BREVO_API_KEY) {
      const res = await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: { "Content-Type": "application/json", "api-key": process.env.BREVO_API_KEY },
        body: JSON.stringify({
          sender: { name: sender.name, email: sender.email },
          to: [{ email: to }],
          subject,
          htmlContent: html,
        }),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error((err as any).message || `Brevo API error ${res.status}`)
      }
      console.log(`[email] sent "${subject}" → ${to} (brevo, from: ${from})`)
      return
    }

    // 3. Resend SMTP relay
    if (process.env.RESEND_API_KEY) {
      const transport = nodemailer.createTransport({
        host: "smtp.resend.com", port: 465, secure: true,
        auth: { user: "resend", pass: process.env.RESEND_API_KEY },
      })
      await transport.sendMail({ from, to, subject, html })
      console.log(`[email] sent "${subject}" → ${to} (resend, from: ${from})`)
      return
    }

    // 4. No provider — log only
    console.warn("[email] No provider configured (set SMTP in Admin → Settings, or BREVO_API_KEY / RESEND_API_KEY). Would have sent:", { to, subject })
  } catch (err: any) {
    console.error(`[email] FAILED "${subject}" → ${to} | from: ${from} | error: ${err?.message}`)
    throw err
  }
}

// ---------------------------------------------------------------------------
// Store metadata (name / logo / url) for email templates
// ---------------------------------------------------------------------------

async function getStoreMeta() {
  const settings = await prisma.setting.findMany({
    where: { key: { in: ["store_name", "store_logo", "support_email", "store_url"] } },
  })
  const map = Object.fromEntries(settings.map((s) => [s.key, s.value]))
  return {
    name: map.store_name || BRAND_NAME,
    logo: map.store_logo || "",
    email: map.support_email || process.env.FROM_EMAIL || DEFAULT_FROM_EMAIL,
    url: map.store_url || APP_URL,
  }
}

async function getAdminEmail(fallback = "") {
  const rows = await prisma.setting.findMany({ where: { key: { in: ["admin_notification_email", "support_email"] } } })
  const s = Object.fromEntries(rows.map((r) => [r.key, r.value]))
  return s.admin_notification_email || s.support_email || fallback
}

// ---------------------------------------------------------------------------
// Base HTML template — Bindu Premium navy / orange
// The grid-2 / item-row / total-row blocks accept both the class-based cells
// (grid-2-cell, item-left, …) and plain child <div>/<span> elements.
// ---------------------------------------------------------------------------

function baseTemplate(store: { name: string; logo: string; url: string }, content: string, recipientEmail?: string) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>
*{box-sizing:border-box;margin:0;padding:0}
body,#body-table{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Arial,sans-serif;background:#F8F9FA;color:#1F2937;font-size:15px;line-height:1.65;-webkit-text-size-adjust:100%}
.wrap{max-width:600px;margin:0 auto;background:#FFFFFF;border:1px solid #E5E7EB}
.header{background:#071B3B;padding:30px 32px;text-align:center;border-bottom:3px solid #FF6A00}
.header-eyebrow{font-size:9px;font-weight:700;letter-spacing:0.35em;text-transform:uppercase;color:#FF6A00;margin-bottom:10px}
.header-name{color:#FFFFFF;font-size:20px;font-weight:800;letter-spacing:0.25em;text-transform:uppercase}
.body{padding:36px 32px;background:#FFFFFF}
.footer{padding:24px 32px;text-align:center;font-size:11px;color:#6B7280;border-top:1px solid #E5E7EB;background:#F8F9FA;letter-spacing:0.03em}
.footer a{color:#6B7280;text-decoration:none}
.footer a:hover{color:#FF6A00}
.btn{display:inline-block;background:#FF6A00;color:#FFFFFF !important;padding:13px 32px;text-decoration:none;font-weight:700;font-size:12px;letter-spacing:0.15em;text-transform:uppercase;margin:24px 0 8px}
.divider{border:none;border-top:1px solid #E5E7EB;margin:28px 0}
.muted{color:#6B7280;font-size:13px}
.label{font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.15em;color:#6B7280;margin-bottom:5px}
.value{font-size:15px;font-weight:600;color:#1F2937}
.grid-2{display:table;width:100%;margin:20px 0}
.grid-2-cell,.grid-2>div{display:table-cell;width:50%;vertical-align:top;padding-right:16px}
.grid-2-cell:last-child,.grid-2>div:last-child{padding-right:0}
.item-row{display:table;width:100%;padding:13px 0;border-bottom:1px solid #E5E7EB}
.item-row:last-child{border-bottom:none}
.item-left,.item-row>div{display:table-cell;vertical-align:top}
.item-right,.item-row>div:last-child{display:table-cell;vertical-align:top;text-align:right;white-space:nowrap;padding-left:16px;font-weight:600;color:#1F2937}
.total-row{display:table;width:100%;padding:5px 0;font-size:13px;color:#6B7280}
.total-row-label,.total-row>span:first-child{display:table-cell}
.total-row-value,.total-row>span:last-child{display:table-cell;text-align:right}
.total-final{display:table;width:100%;padding:14px 0;font-size:16px;font-weight:700;border-top:2px solid #071B3B;margin-top:10px;color:#071B3B}
.total-final-label,.total-final>span:first-child{display:table-cell;color:#071B3B}
.total-final-value,.total-final>span:last-child{display:table-cell;text-align:right;color:#FF6A00}
.tag{display:inline-block;background:#F1F5F9;border:1px solid #E5E7EB;color:#4B5563;padding:3px 10px;font-size:11px;font-weight:600;letter-spacing:0.08em;text-transform:uppercase}
.tag-green{background:#ECFDF3;border-color:#A7F3D0;color:#15803D}
.tag-red{background:#FEF2F2;border-color:#FECACA;color:#B91C1C}
.tag-gold{background:#FFFBEB;border-color:#FDE68A;color:#B45309}
.tag-cyan{background:#FFF4EB;border-color:#FFD9B8;color:#FF6A00}
.alert{background:#FFF4EB;border:1px solid #FFD9B8;border-left:3px solid #FF6A00;padding:16px 20px;margin:20px 0;font-size:14px;color:#4B5563}
.mono{font-family:'Courier New',Courier,monospace;letter-spacing:0.08em}
.section-label{font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.2em;color:#6B7280;margin:24px 0 14px;padding-bottom:8px;border-bottom:1px solid #E5E7EB}
.highlight-box{background:#F8F9FA;border:1px solid #E5E7EB;padding:28px;text-align:center;margin:24px 0}
</style>
</head>
<body bgcolor="#F8F9FA" style="background:#F8F9FA;margin:0;padding:24px 0" id="body-table">
<div class="wrap">

<div class="header">
  ${store.logo ? `<img src="${store.logo}" alt="${store.name}" style="height:32px;margin-bottom:14px;display:block;margin-left:auto;margin-right:auto">` : `<div class="header-eyebrow">Style, Within.</div>`}
  <div class="header-name">${store.name}</div>
</div>

<div class="body">${content}</div>

<div class="footer">
  <p style="margin-bottom:6px">&copy; ${dhakaYear()} ${store.name.toUpperCase()} &nbsp;&mdash;&nbsp; <a href="${store.url}">${store.url}</a></p>
  <p>Questions? Reply to this email or reach out to our support team.</p>
  ${recipientEmail
    ? `<p style="margin-top:10px"><a href="${store.url}/api/store/unsubscribe?email=${encodeURIComponent(recipientEmail)}">Unsubscribe</a> from marketing emails.</p>`
    : ""
  }
</div>

</div>
</body>
</html>`
}

// ---------------------------------------------------------------------------
// Email send functions
// ---------------------------------------------------------------------------

type OrderEmailData = {
  to: string
  orderId?: string
  orderNumber: string
  customerName: string
  items: { productName: string; size: string; color: string; quantity: number; price: number }[]
  subtotal: number
  shippingCharge: number
  discount: number
  giftWrapCharge: number
  total: number
  paymentMethod: string
  shippingName: string
  shippingPhone: string
  shippingAddress: string
  shippingArea: string
  shippingDistrict: string
  shippingDivision: string
  note?: string | null
  giftWrap?: boolean
  giftMessage?: string | null
}

// Generic email sender — used for campaigns and other custom emails
export async function sendEmail({ to, subject, html }: { to: string; subject: string; html: string }) {
  await sendMail(to, subject, html)
}

export async function sendOrderConfirmation(data: OrderEmailData) {
  const store = await getStoreMeta()
  const itemRows = data.items.map((i) => `
    <div class="item-row">
      <div class="item-left">
        <div style="font-weight:600;color:#1F2937">${i.productName}</div>
        <div class="muted" style="margin-top:3px">${i.size} / ${i.color} &nbsp;&times;${i.quantity}</div>
      </div>
      <div class="item-right">৳${(i.price * i.quantity).toLocaleString()}</div>
    </div>`).join("")

  const content = `
    <p class="label" style="color:#FF6A00;margin-bottom:8px">Order confirmed</p>
    <h1 style="font-size:26px;font-weight:800;color:#071B3B;letter-spacing:-0.02em;margin-bottom:10px">Your order is in.</h1>
    <p class="muted">Hi ${data.customerName} — we've received your order and it's being processed. You'll hear from us when it ships.</p>
    <hr class="divider">
    <div class="grid-2">
      <div class="grid-2-cell"><div class="label">Order number</div><div class="value mono">${data.orderNumber}</div></div>
      <div class="grid-2-cell"><div class="label">Payment</div><div class="value">${data.paymentMethod}</div></div>
    </div>
    <div class="section-label">Items ordered</div>
    ${itemRows}
    <div style="margin-top:20px">
      <div class="total-row"><div class="total-row-label">Subtotal</div><div class="total-row-value">৳${data.subtotal.toLocaleString()}</div></div>
      ${data.shippingCharge > 0 ? `<div class="total-row"><div class="total-row-label">Shipping</div><div class="total-row-value">৳${data.shippingCharge.toLocaleString()}</div></div>` : `<div class="total-row"><div class="total-row-label">Shipping</div><div class="total-row-value"><span class="tag tag-green">Free</span></div></div>`}
      ${data.discount > 0 ? `<div class="total-row"><div class="total-row-label">Discount</div><div class="total-row-value" style="color:#15803D">−৳${data.discount.toLocaleString()}</div></div>` : ""}
      ${data.giftWrapCharge > 0 ? `<div class="total-row"><div class="total-row-label">Gift wrap</div><div class="total-row-value">৳${data.giftWrapCharge.toLocaleString()}</div></div>` : ""}
      <div class="total-final"><div class="total-final-label">Total</div><div class="total-final-value">৳${data.total.toLocaleString()}</div></div>
    </div>
    <hr class="divider">
    <div class="section-label">Shipping to</div>
    <p style="font-weight:600;color:#1F2937">${data.shippingName}</p>
    <p class="muted" style="margin-top:4px">${data.shippingPhone}</p>
    <p class="muted">${data.shippingAddress}, ${data.shippingArea}</p>
    <p class="muted">${data.shippingDistrict}, ${data.shippingDivision}</p>
    ${data.note ? `<div class="alert" style="margin-top:20px"><strong style="color:#1F2937">Your note:</strong> ${data.note}</div>` : ""}
    ${data.giftWrap ? `<div class="alert" style="margin-top:16px"><strong style="color:#1F2937">Gift wrapped</strong>${data.giftMessage ? ` &mdash; &ldquo;${data.giftMessage}&rdquo;` : ""}</div>` : ""}
    <a href="${data.orderId ? `${store.url}/order/${data.orderId}` : `${store.url}/track?order=${encodeURIComponent(data.orderNumber)}`}" class="btn">Track your order</a>
    <hr class="divider">
    <div class="section-label">What happens next</div>
    <div style="display:table;width:100%;margin-bottom:8px">
      <div style="display:table-cell;width:24px;vertical-align:top;padding-top:2px"><span style="display:inline-block;width:20px;height:20px;background:#FF6A00;color:#FFFFFF;text-align:center;line-height:20px;font-size:10px;font-weight:700">1</span></div>
      <div style="display:table-cell;vertical-align:top;padding-left:12px"><p style="font-weight:600;color:#1F2937;margin-bottom:2px">We pack your order</p><p class="muted" style="font-size:13px">Quality-checked and sealed within 24 hrs.</p></div>
    </div>
    <div style="display:table;width:100%;margin-bottom:8px">
      <div style="display:table-cell;width:24px;vertical-align:top;padding-top:2px"><span style="display:inline-block;width:20px;height:20px;background:#FF6A00;color:#FFFFFF;text-align:center;line-height:20px;font-size:10px;font-weight:700">2</span></div>
      <div style="display:table-cell;vertical-align:top;padding-left:12px"><p style="font-weight:600;color:#1F2937;margin-bottom:2px">Dispatch confirmation</p><p class="muted" style="font-size:13px">You'll get a tracking number the moment it ships.</p></div>
    </div>
    <div style="display:table;width:100%">
      <div style="display:table-cell;width:24px;vertical-align:top;padding-top:2px"><span style="display:inline-block;width:20px;height:20px;background:#E5E7EB;border:1px solid #D1D5DB;color:#FF6A00;text-align:center;line-height:18px;font-size:10px;font-weight:700">3</span></div>
      <div style="display:table-cell;vertical-align:top;padding-left:12px"><p style="font-weight:600;color:#1F2937;margin-bottom:2px">Delivery in 1–3 days</p><p class="muted" style="font-size:13px">Delivered to your door.</p></div>
    </div>`

  await sendMail(data.to, `Order confirmed — ${data.orderNumber}`, baseTemplate(store, content))
}

export async function sendShippingDispatched(data: {
  to: string
  customerName: string
  orderNumber: string
  courierName: string
  trackingNumber: string
  trackingUrl?: string
}) {
  const store = await getStoreMeta()
  const content = `
    <p class="label" style="color:#FF6A00;margin-bottom:8px">Shipped</p>
    <h1 style="font-size:26px;font-weight:800;color:#071B3B;letter-spacing:-0.02em;margin-bottom:10px">Your order is on the way.</h1>
    <p class="muted">Hi ${data.customerName} — <span class="mono">${data.orderNumber}</span> has been dispatched and is heading to you.</p>
    <hr class="divider">
    <div class="grid-2">
      <div class="grid-2-cell"><div class="label">Courier</div><div class="value">${data.courierName}</div></div>
      <div class="grid-2-cell"><div class="label">Tracking number</div><div class="value mono">${data.trackingNumber || data.orderNumber}</div></div>
    </div>
    <a href="${data.trackingUrl || `${store.url}/track?order=${encodeURIComponent(data.orderNumber)}`}" class="btn">Track shipment</a>
    <p class="muted" style="margin-top:8px">Delivery typically takes 1–3 business days after dispatch.</p>
    <hr class="divider">
    <p style="font-size:13px;color:#6B7280;text-align:center">When it arrives, tag us — <a href="https://www.instagram.com/bindu_wearbd" style="color:#FF6A00;text-decoration:none">@bindu_wearbd</a> — and we'll feature your fit.</p>`

  await sendMail(data.to, `Dispatched — ${data.orderNumber} is on the way!`, baseTemplate(store, content))
}

export async function sendOrderStatusUpdate(data: {
  to: string
  customerName: string
  orderNumber: string
  status: string
  note?: string | null
}) {
  const store = await getStoreMeta()
  const statusLabel: Record<string, string> = {
    CONFIRMED: "Order confirmed",
    PROCESSING: "Being processed",
    PACKED: "Packed and ready for pickup",
    SHIPPED: "Shipped",
    DELIVERED: "Delivered",
    CANCELLED: "Cancelled",
    RETURNED: "Return processed",
  }
  const label = statusLabel[data.status] || data.status
  const isNegative = data.status === "CANCELLED" || data.status === "RETURNED"
  const content = `
    <p class="label" style="color:#FF6A00;margin-bottom:8px">Order update</p>
    <h1 style="font-size:26px;font-weight:800;color:#071B3B;letter-spacing:-0.02em;margin-bottom:10px">Status change on ${data.orderNumber}</h1>
    <p class="muted">Hi ${data.customerName} — here's the latest on your order.</p>
    <hr class="divider">
    <div style="margin:24px 0">
      <div class="label" style="margin-bottom:10px">New status</div>
      <span class="tag ${isNegative ? "tag-red" : "tag-green"}" style="font-size:13px;padding:7px 18px">${label}</span>
    </div>
    ${data.note ? `<div class="alert">${data.note}</div>` : ""}
    <a href="${store.url}/track?order=${encodeURIComponent(data.orderNumber)}" class="btn">Track your order</a>`

  await sendMail(data.to, `${label} — ${data.orderNumber}`, baseTemplate(store, content))
}

export async function sendReturnUpdate(data: {
  to: string
  customerName: string
  orderNumber: string
  status: string
  refundAmount?: number
  adminNote?: string | null
}) {
  const store = await getStoreMeta()
  const isApproved = data.status === "APPROVED" || data.status === "REFUNDED"
  const isRejected = data.status === "REJECTED"
  const label = { APPROVED: "Return approved", REJECTED: "Return rejected", REFUNDED: "Refund processed", RECEIVED: "Return received" }[data.status] || data.status

  const content = `
    <p class="label" style="color:#FF6A00;margin-bottom:8px">Return update</p>
    <h1 style="font-size:26px;font-weight:800;color:#071B3B;letter-spacing:-0.02em;margin-bottom:10px">Your return has been updated.</h1>
    <p class="muted">Hi ${data.customerName} — here's an update on your return request for <span class="mono">${data.orderNumber}</span>.</p>
    <hr class="divider">
    <div style="margin:24px 0">
      <div class="label" style="margin-bottom:10px">Status</div>
      <span class="tag ${isApproved ? "tag-green" : isRejected ? "tag-red" : "tag-gold"}" style="font-size:13px;padding:7px 18px">${label}</span>
    </div>
    ${data.refundAmount && data.refundAmount > 0 ? `<div style="margin-bottom:16px"><div class="label">Refund amount</div><div class="value" style="color:#15803D;font-size:20px;margin-top:4px">৳${data.refundAmount.toLocaleString()}</div></div>` : ""}
    ${data.adminNote ? `<div class="alert">${data.adminNote}</div>` : ""}
    <a href="${store.url}/account/orders" class="btn">View order</a>`

  await sendMail(data.to, `${label} — ${data.orderNumber}`, baseTemplate(store, content))
}

export async function sendGiftCardEmail(data: {
  to: string
  recipientName: string
  senderName: string
  code: string
  amount: number
  message?: string | null
  expiresAt?: Date | null
}) {
  const store = await getStoreMeta()
  const content = `
    <p class="label" style="color:#FF6A00;margin-bottom:8px">Gift card</p>
    <h1 style="font-size:26px;font-weight:800;color:#071B3B;letter-spacing:-0.02em;margin-bottom:10px">You've received a gift card.</h1>
    <p class="muted"><strong style="color:#1F2937">${data.senderName}</strong> sent you a ${store.name} gift card.</p>
    ${data.message ? `<div class="alert" style="margin:24px 0;font-style:italic;color:#4B5563">&ldquo;${data.message}&rdquo;</div>` : "<hr class='divider'>"}
    <div class="highlight-box">
      <div class="label" style="text-align:center;margin-bottom:6px">Gift card value</div>
      <div style="font-size:44px;font-weight:800;color:#FF6A00;letter-spacing:-0.02em;margin-bottom:20px">৳${data.amount.toLocaleString()}</div>
      <div class="label" style="text-align:center;margin-bottom:8px">Redemption code</div>
      <div style="font-size:22px;font-weight:700;font-family:'Courier New',Courier,monospace;letter-spacing:0.2em;color:#FFFFFF;background:#071B3B;border:1px dashed #FF6A00;padding:14px 28px;display:inline-block">${data.code}</div>
    </div>
    ${data.expiresAt ? `<p class="muted" style="text-align:center;margin-top:4px">Valid until ${new Date(data.expiresAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}</p>` : ""}
    <a href="${store.url}" class="btn" style="display:block;text-align:center">Start shopping</a>`

  await sendMail(data.to, `${data.senderName} sent you a ৳${data.amount.toLocaleString()} ${store.name} gift card`, baseTemplate(store, content))
}

export async function sendAdminNewOrder(data: {
  orderNumber: string
  customerName: string
  customerEmail: string
  customerPhone: string
  items: { productName: string; size: string; color: string; quantity: number; price: number }[]
  subtotal: number
  shippingCharge: number
  discount: number
  total: number
  paymentMethod: string
  shippingAddress: string
  shippingArea: string
  shippingDistrict: string
  shippingDivision: string
}) {
  const store = await getStoreMeta()
  const rows = await prisma.setting.findMany({ where: { key: { in: ["admin_notification_email", "support_email"] } } })
  const s = Object.fromEntries(rows.map((r) => [r.key, r.value]))
  const adminEmail = s.admin_notification_email || s.support_email
  if (!adminEmail) return

  const itemRows = data.items.map((i) => `
    <div class="item-row">
      <div class="item-left">
        <div style="font-weight:600;color:#1F2937">${i.productName}</div>
        <div class="muted" style="margin-top:3px">${i.size} / ${i.color} &nbsp;&times;${i.quantity}</div>
      </div>
      <div class="item-right">৳${(i.price * i.quantity).toLocaleString()}</div>
    </div>`).join("")

  const content = `
    <p class="label" style="color:#FF6A00;margin-bottom:8px">New order</p>
    <h1 style="font-size:26px;font-weight:800;color:#071B3B;letter-spacing:-0.02em;margin-bottom:10px">Order just landed.</h1>
    <p class="muted">A new order has been placed in your store.</p>
    <hr class="divider">
    <div class="grid-2">
      <div class="grid-2-cell"><div class="label">Order number</div><div class="value mono">${data.orderNumber}</div></div>
      <div class="grid-2-cell"><div class="label">Payment</div><div class="value">${data.paymentMethod}</div></div>
    </div>
    <div class="grid-2">
      <div class="grid-2-cell"><div class="label">Customer</div><div class="value">${data.customerName}</div></div>
      <div class="grid-2-cell"><div class="label">Phone</div><div class="value">${data.customerPhone}</div></div>
    </div>
    ${data.customerEmail ? `<p class="muted" style="margin-top:-8px;margin-bottom:12px">${data.customerEmail}</p>` : ""}
    <div class="section-label">Items ordered</div>
    ${itemRows}
    <div style="margin-top:20px">
      <div class="total-row"><div class="total-row-label">Subtotal</div><div class="total-row-value">৳${data.subtotal.toLocaleString()}</div></div>
      ${data.shippingCharge > 0 ? `<div class="total-row"><div class="total-row-label">Shipping</div><div class="total-row-value">৳${data.shippingCharge.toLocaleString()}</div></div>` : `<div class="total-row"><div class="total-row-label">Shipping</div><div class="total-row-value" style="color:#15803D">Free</div></div>`}
      ${data.discount > 0 ? `<div class="total-row"><div class="total-row-label">Discount</div><div class="total-row-value" style="color:#15803D">−৳${data.discount.toLocaleString()}</div></div>` : ""}
      <div class="total-final"><div class="total-final-label">Total</div><div class="total-final-value">৳${data.total.toLocaleString()}</div></div>
    </div>
    <hr class="divider">
    <div class="section-label">Ship to</div>
    <p class="muted">${data.shippingAddress}, ${data.shippingArea}, ${data.shippingDistrict}, ${data.shippingDivision}</p>
    <a href="${store.url}/admin/orders" class="btn">View in admin</a>`

  await sendMail(adminEmail, `New order — ${data.orderNumber} (৳${data.total.toLocaleString()})`, baseTemplate(store, content))
}

export async function sendWelcomeEmail(data: { to: string; name: string }) {
  const store = await getStoreMeta()
  const content = `
    <p class="label" style="color:#FF6A00;margin-bottom:8px">Welcome</p>
    <h1 style="font-size:26px;font-weight:800;color:#071B3B;letter-spacing:-0.02em;margin-bottom:10px">You're in.</h1>
    <p class="muted">Hi ${data.name} — your ${store.name} account is live and ready to go.</p>
    <hr class="divider">
    <p style="color:#4B5563;line-height:1.8">Explore the latest drops, save your favourites, and track every order &mdash; all from one place.</p>
    <a href="${store.url}/shop" class="btn">Start shopping</a>`

  await sendMail(data.to, `Welcome to ${store.name}`, baseTemplate(store, content))
}

export async function sendStoreCreditIssued(data: {
  to: string
  customerName: string
  amount: number
  reason: string
  balance: number
}) {
  const store = await getStoreMeta()
  const content = `
    <p class="label" style="color:#FF6A00;margin-bottom:8px">Store credit</p>
    <h1 style="font-size:26px;font-weight:800;color:#071B3B;letter-spacing:-0.02em;margin-bottom:10px">Credit added to your account.</h1>
    <p class="muted">Hi ${data.customerName} — you've received store credit.</p>
    <hr class="divider">
    <div class="grid-2">
      <div class="grid-2-cell"><div class="label">Amount added</div><div style="font-size:22px;font-weight:800;color:#15803D;margin-top:6px">+৳${data.amount.toLocaleString()}</div></div>
      <div class="grid-2-cell"><div class="label">New balance</div><div style="font-size:22px;font-weight:800;color:#1F2937;margin-top:6px">৳${data.balance.toLocaleString()}</div></div>
    </div>
    ${data.reason ? `<div class="alert" style="margin-top:0">Reason: ${data.reason}</div>` : ""}
    <a href="${store.url}/shop" class="btn">Use your credit</a>`

  await sendMail(data.to, `৳${data.amount.toLocaleString()} store credit added to your account`, baseTemplate(store, content))
}

type AbandonedCartItem = { name?: string; productName?: string; size?: string | null; color?: string | null; quantity: number; price: number; image?: string | null }

// Accepts both call shapes: the sequence-based Bindu cron ({ items, subtotal, sequence })
// and the recovery-link admin flow ({ cartItems, cartTotal, recoveryUrl, … }).
export type AbandonedCartEmailInput =
  | { to: string; customerName?: string | null; items: AbandonedCartItem[]; subtotal: number; sequence?: 1 | 2 | 3; couponCode?: string | null; discountPercent?: number; recoveryUrl?: string; note?: string; cartItems?: undefined; cartTotal?: undefined }
  | { to: string; customerName?: string | null; cartItems: AbandonedCartItem[]; cartTotal: number; recoveryUrl?: string; couponCode?: string | null; discountPercent?: number; note?: string; sequence?: 1 | 2 | 3; items?: undefined; subtotal?: undefined }

export async function sendAbandonedCartEmail(data: AbandonedCartEmailInput) {
  const store = await getStoreMeta()
  const items = (data.cartItems ?? data.items ?? []) as AbandonedCartItem[]
  const subtotal = data.cartTotal ?? data.subtotal ?? 0
  const sequence = data.sequence ?? 1
  const couponCode = data.couponCode || null
  const recoveryUrl = data.recoveryUrl || `${store.url}/cart`
  const greeting = data.customerName ? `Hi ${data.customerName.split(" ")[0]},` : "Hey there,"
  const headlines: Record<number, string> = {
    1: "You left something behind",
    2: "Your cart is still waiting",
    3: "Last chance — your cart expires soon",
  }
  const sublines: Record<number, string> = {
    1: "You started shopping but didn't finish. Your items are still saved.",
    2: "Just a reminder — your bag is packed and ready. Complete your order before it sells out.",
    3: "This is your final reminder. Items in your cart may sell out soon.",
  }
  const itemRows = items.slice(0, 3).map((i) => {
    const name = i.name || i.productName || "Item"
    const variant = [i.size, i.color].filter(Boolean).join(" / ")
    return `<div class="item-row">${i.image ? `<div style="width:68px"><img src="${i.image}" alt="${name}" style="width:56px;height:56px;object-fit:cover;display:block"></div>` : ""}<div><div style="font-weight:600;color:#1F2937">${name}</div><div class="muted" style="margin-top:3px">${variant ? `${variant} ` : ""}&times;${i.quantity}</div></div><div>৳${(i.price * i.quantity).toLocaleString()}</div></div>`
  }).join("")
  const couponBlock = couponCode
    ? `<div class="alert"><strong style="color:#1F2937">Use code <span class="mono" style="color:#FF6A00">${couponCode}</span>${data.discountPercent ? ` for ${data.discountPercent}% off` : " for an extra discount"}</strong> when you complete your order.</div>`
    : ""
  const noteBlock = data.note ? `<div class="alert">${data.note}</div>` : ""
  const content = `
    <p class="label" style="color:#FF6A00;margin-bottom:8px">Your cart</p>
    <h1 style="font-size:26px;font-weight:800;color:#071B3B;letter-spacing:-0.02em;margin-bottom:10px">${headlines[sequence]}</h1>
    <p class="muted">${greeting} ${sublines[sequence]}</p>
    <hr class="divider">
    ${itemRows}
    <div style="margin-top:20px" class="total-final"><div class="total-final-label">Subtotal</div><div class="total-final-value">৳${subtotal.toLocaleString()}</div></div>
    ${couponBlock}
    ${noteBlock}
    <a href="${recoveryUrl}" class="btn">Complete your purchase</a>`
  const subjects: Record<number, string> = {
    1: `You left something in your cart`,
    2: `Your cart is still waiting for you`,
    3: `Last chance — complete your order`,
  }
  const subject = couponCode && data.discountPercent
    ? `${data.discountPercent}% off your reserved bag — complete your ${store.name} order`
    : subjects[sequence]
  await sendMail(data.to, subject, baseTemplate(store, content, data.to))
}

export async function sendBackInStockAlert({ to, productName, variantLabel, productUrl }: { to: string; productName: string; variantLabel: string; productUrl: string }) {
  const store = await getStoreMeta()
  const content = `
    <p class="label" style="color:#FF6A00;margin-bottom:8px">Back in stock</p>
    <h1 style="font-size:26px;font-weight:800;color:#071B3B;letter-spacing:-0.02em;margin-bottom:10px">It's back.</h1>
    <p class="muted">You asked us to notify you when <strong style="color:#1F2937">${productName}</strong> (${variantLabel}) was back. It's available now &mdash; grab it before it sells out again.</p>
    <hr class="divider">
    <a href="${productUrl}" class="btn">Shop now</a>`
  await sendMail(to, `${productName} is back in stock!`, baseTemplate(store, content))
}

export async function sendDropNotifyConfirmation(data: {
  to: string
  productName: string
  productSlug: string
  releaseAt: Date
}) {
  const store = await getStoreMeta()
  const releaseDate = data.releaseAt.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })
  const releaseTime = data.releaseAt.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Dhaka" })
  const productUrl = `${store.url}/shop/${data.productSlug}`
  const content = `
    <p class="label" style="color:#FF6A00;margin-bottom:8px">Drop notification</p>
    <h1 style="font-size:26px;font-weight:800;color:#071B3B;letter-spacing:-0.02em;margin-bottom:10px">You're on the list.</h1>
    <p class="muted">We'll email you the moment <strong style="color:#1F2937">${data.productName}</strong> drops. You won't miss it.</p>
    <hr class="divider">
    <div class="highlight-box">
      <div class="label" style="text-align:center;margin-bottom:6px">Scheduled drop</div>
      <div style="font-size:20px;font-weight:800;color:#071B3B;margin-bottom:4px">${data.productName}</div>
      <div style="font-size:14px;color:#FF6A00;font-weight:600;letter-spacing:0.05em">${releaseDate} &nbsp;·&nbsp; ${releaseTime} BST</div>
    </div>
    <p class="muted" style="text-align:center;font-size:12px;margin-top:-8px">Limited units. No restock after sellout.</p>
    <a href="${productUrl}" class="btn" style="display:block;text-align:center">Preview the drop →</a>`

  await sendMail(data.to, `You're in — ${data.productName} drops ${releaseDate}`, baseTemplate(store, content))
}

export async function sendStyleFollowUp(data: {
  to: string
  customerName: string
  orderNumber: string
  orderId: string
  items: { productName: string; size: string; color: string; productSlug?: string | null; imageUrl?: string | null }[]
}) {
  const store = await getStoreMeta()
  const firstName = data.customerName.split(" ")[0]

  const itemHighlight = data.items[0]
  const imageBlock = itemHighlight?.imageUrl
    ? `<div style="text-align:center;margin:24px 0"><img src="${itemHighlight.imageUrl}" alt="${itemHighlight.productName}" style="max-width:280px;width:100%;display:inline-block;border:1px solid #E5E7EB"></div>`
    : ""

  const styleLines = [
    "Keep it clean — let one statement piece do the talking, with neutrals around it.",
    "Pair a Panjabi with tailored trousers or crisp white pyjamas for a modern festive look.",
    "Roll the sleeves once. It sharpens the silhouette and makes any shirt feel intentional.",
    "Stay in one tonal family — navy, stone and off-white layer together effortlessly.",
    "Finish with good leather — a belt and shoes that match lift the whole outfit.",
  ]

  const tipItems = styleLines.map(tip =>
    `<div style="display:flex;gap:12px;padding:12px 0;border-bottom:1px solid #E5E7EB;font-size:14px;color:#4B5563;line-height:1.6">
      <span style="color:#FF6A00;font-weight:700;flex-shrink:0">—</span>
      <span>${tip}</span>
    </div>`
  ).join("")

  const reviewUrl = itemHighlight?.productSlug
    ? `${store.url}/shop/${itemHighlight.productSlug}#reviews`
    : `${store.url}/account/orders`

  const content = `
    <p class="label" style="color:#FF6A00;margin-bottom:8px">Your order · ${data.orderNumber}</p>
    <h1 style="font-size:26px;font-weight:800;color:#071B3B;letter-spacing:-0.02em;margin-bottom:10px">How are you styling it?</h1>
    <p class="muted">Hi ${firstName} — your order arrived a few days ago. We hope it fits the way it should.</p>
    <hr class="divider">
    ${imageBlock}
    <div class="section-label">Five ways to wear it</div>
    ${tipItems}
    <hr class="divider">
    <div class="highlight-box">
      <div style="font-size:13px;color:#6B7280;margin-bottom:10px;letter-spacing:0.05em;text-transform:uppercase;font-weight:700">Share your fit</div>
      <p style="color:#4B5563;font-size:14px;line-height:1.7;margin-bottom:14px">Tag us on Instagram and we&apos;ll feature your look on our page. Every drop has a story. Make it yours.</p>
      <a href="https://www.instagram.com/bindu_wearbd" style="display:inline-block;font-size:11px;font-weight:700;letter-spacing:0.2em;text-transform:uppercase;color:#FF6A00;border:1px solid #FF6A00;padding:10px 24px;text-decoration:none">@bindu_wearbd →</a>
    </div>
    <div style="margin-top:24px;text-align:center">
      <p class="muted" style="margin-bottom:12px;font-size:13px">Happy with your purchase? Leave a quick review — it takes 30 seconds and means a lot.</p>
      <a href="${reviewUrl}" class="btn">Leave a review</a>
    </div>`

  await sendMail(data.to, `How are you styling it? — ${data.items[0]?.productName || "your Bindu order"}`, baseTemplate(store, content, data.to))
}

// Accepts the multi-item Bindu shape ({ items }) and the single-product shape ({ productName }).
export async function sendReviewRequest(data: {
  to: string
  customerName: string
  orderNumber: string
  items?: { productName: string; productSlug?: string | null; imageUrl?: string | null }[]
  productName?: string
}) {
  const store = await getStoreMeta()
  const firstName = (data.customerName || "there").split(" ")[0]
  const items: { productName: string; productSlug?: string | null }[] = data.items?.length
    ? data.items
    : [{ productName: data.productName || "your order", productSlug: null }]
  const firstItem = items[0]
  const reviewLink = (slug?: string | null) => (slug ? `${store.url}/shop/${slug}#reviews` : `${store.url}/account/orders`)

  const itemLinks = items.slice(0, 3).map((item) =>
    `<div style="padding:10px 0;border-bottom:1px solid #E5E7EB">
      <a href="${reviewLink(item.productSlug)}" style="color:#1F2937;text-decoration:none;font-weight:600;font-size:14px">${item.productName}</a>
      &nbsp;<a href="${reviewLink(item.productSlug)}" style="color:#FF6A00;font-size:12px;font-family:'Courier New',monospace;letter-spacing:0.05em">Rate it →</a>
    </div>`
  ).join("")

  const content = `
    <p class="label" style="color:#FF6A00;margin-bottom:8px">Quick favour</p>
    <h1 style="font-size:26px;font-weight:800;color:#071B3B;letter-spacing:-0.02em;margin-bottom:10px">${data.items?.length ? "How did we do?" : `How was your ${firstItem.productName}?`}</h1>
    <p class="muted">Hi ${firstName} — your order <span class="mono">${data.orderNumber}</span> arrived a couple of days ago. A quick review helps other buyers and it means a lot to us.</p>
    <hr class="divider">
    <div class="section-label">Your items</div>
    ${itemLinks}
    <div class="highlight-box" style="margin-top:28px;text-align:center">
      <p style="color:#6B7280;font-size:13px;margin-bottom:14px">Takes 30 seconds. Honest feedback only — good or bad.</p>
      <a href="${reviewLink(firstItem.productSlug)}" class="btn" style="display:inline-block">Leave a review</a>
    </div>
    <p class="muted" style="text-align:center;margin-top:16px;font-size:12px">Or <a href="${store.url}/account/orders" style="color:#6B7280">view your order</a> anytime.</p>`

  const subject = data.items?.length ? `How was your order? — ${data.orderNumber}` : `How was your ${firstItem.productName}?`
  await sendMail(data.to, subject, baseTemplate(store, content, data.to))
}

export async function sendWishlistRestockAlert(data: {
  to: string
  customerName: string
  productName: string
  productSlug: string
  imageUrl?: string | null
  variantLabel: string
}) {
  const store = await getStoreMeta()
  const productUrl = `${store.url}/shop/${data.productSlug}`
  const firstName = data.customerName.split(" ")[0]
  const imageBlock = data.imageUrl
    ? `<div style="text-align:center;margin:20px 0"><img src="${data.imageUrl}" alt="${data.productName}" style="max-width:200px;width:100%;display:inline-block;border:1px solid #E5E7EB"></div>`
    : ""

  const content = `
    <p class="label" style="color:#FF6A00;margin-bottom:8px">Wishlist alert</p>
    <h1 style="font-size:26px;font-weight:800;color:#071B3B;letter-spacing:-0.02em;margin-bottom:10px">Back in stock.</h1>
    <p class="muted">Hi ${firstName} — something on your wishlist just came back.</p>
    <hr class="divider">
    ${imageBlock}
    <div style="margin:20px 0">
      <div class="label">Product</div>
      <div class="value" style="margin-top:4px">${data.productName}</div>
      <div class="muted" style="margin-top:4px;font-size:13px">${data.variantLabel}</div>
    </div>
    <div class="alert">Limited stock — it may not last. Get it before it sells out again.</div>
    <a href="${productUrl}" class="btn">Shop now →</a>
    <p class="muted" style="margin-top:12px;font-size:12px">You're receiving this because you wishlisted this item.</p>`

  await sendMail(data.to, `${data.productName} is back in stock!`, baseTemplate(store, content, data.to))
}

export async function sendWishlistSaleAlert(data: {
  to: string
  customerName: string
  productName: string
  productSlug: string
  originalPrice: number
  salePrice: number
  imageUrl?: string | null
}) {
  const store = await getStoreMeta()
  const productUrl = `${store.url}/shop/${data.productSlug}`
  const firstName = data.customerName.split(" ")[0]
  const savings = data.originalPrice - data.salePrice
  const pct = Math.round((savings / data.originalPrice) * 100)
  const imageBlock = data.imageUrl
    ? `<div style="text-align:center;margin:20px 0"><img src="${data.imageUrl}" alt="${data.productName}" style="max-width:200px;width:100%;display:inline-block;border:1px solid #E5E7EB"></div>`
    : ""

  const content = `
    <p class="label" style="color:#FF6A00;margin-bottom:8px">Wishlist alert</p>
    <h1 style="font-size:26px;font-weight:800;color:#071B3B;letter-spacing:-0.02em;margin-bottom:10px">Price drop on your wishlist.</h1>
    <p class="muted">Hi ${firstName} — an item you saved just went on sale.</p>
    <hr class="divider">
    ${imageBlock}
    <div style="margin:20px 0">
      <div class="label">Product</div>
      <div class="value" style="margin-top:4px">${data.productName}</div>
    </div>
    <div class="grid-2" style="margin:0">
      <div class="grid-2-cell">
        <div class="label">Was</div>
        <div style="font-size:18px;font-weight:700;color:#6B7280;text-decoration:line-through;margin-top:4px">৳${data.originalPrice.toLocaleString()}</div>
      </div>
      <div class="grid-2-cell">
        <div class="label">Now</div>
        <div style="font-size:22px;font-weight:800;color:#15803D;margin-top:4px">৳${data.salePrice.toLocaleString()} <span style="font-size:13px;color:#15803D;font-weight:600">(${pct}% off)</span></div>
      </div>
    </div>
    <a href="${productUrl}" class="btn">Get it now →</a>
    <p class="muted" style="margin-top:12px;font-size:12px">You're receiving this because you wishlisted this item. Sale prices may change.</p>`

  await sendMail(data.to, `${pct}% off — ${data.productName} just dropped in price`, baseTemplate(store, content, data.to))
}

export async function sendLowStockAlert(variants: { productName: string; size: string; color: string; stock: number; sku?: string | null }[]) {
  const store = await getStoreMeta()
  // Use dedicated admin notification email if configured, fall back to support email
  const settingRows = await prisma.setting.findMany({ where: { key: { in: ["admin_notification_email"] } } })
  const settingMap = Object.fromEntries(settingRows.map(r => [r.key, r.value]))
  const adminEmail = settingMap.admin_notification_email || store.email
  const rows = variants.map(v =>
    `<tr><td style="padding:10px 8px;border-bottom:1px solid #E5E7EB;color:#1F2937">${v.productName}</td><td style="padding:10px 8px;border-bottom:1px solid #E5E7EB;color:#4B5563">${v.size} / ${v.color}</td><td style="padding:10px 8px;border-bottom:1px solid #E5E7EB;font-family:'Courier New',monospace;color:#6B7280;font-size:12px">${v.sku || "—"}</td><td style="padding:10px 8px;border-bottom:1px solid #E5E7EB;font-weight:700;color:${v.stock === 0 ? "#B91C1C" : "#B45309"}">${v.stock === 0 ? "OUT OF STOCK" : `${v.stock} left`}</td></tr>`
  ).join("")
  const content = `
    <p class="label" style="color:#B91C1C;margin-bottom:8px">Low stock alert</p>
    <h1 style="font-size:26px;font-weight:800;color:#071B3B;letter-spacing:-0.02em;margin-bottom:10px">${variants.length} variant${variants.length !== 1 ? "s" : ""} need restocking.</h1>
    <p class="muted">Review and restock these items to avoid running out.</p>
    <hr class="divider">
    <table style="width:100%;border-collapse:collapse;font-size:13px">
      <thead><tr style="background:#F8F9FA">
        <th style="padding:10px 8px;text-align:left;font-size:10px;letter-spacing:0.15em;text-transform:uppercase;color:#6B7280;font-weight:700">Product</th>
        <th style="padding:10px 8px;text-align:left;font-size:10px;letter-spacing:0.15em;text-transform:uppercase;color:#6B7280;font-weight:700">Variant</th>
        <th style="padding:10px 8px;text-align:left;font-size:10px;letter-spacing:0.15em;text-transform:uppercase;color:#6B7280;font-weight:700">SKU</th>
        <th style="padding:10px 8px;text-align:left;font-size:10px;letter-spacing:0.15em;text-transform:uppercase;color:#6B7280;font-weight:700">Stock</th>
      </tr></thead>
      <tbody>${rows}</tbody>
    </table>
    <a href="${store.url}/admin/inventory" class="btn">View inventory</a>`
  await sendMail(adminEmail, `[${store.name}] Low stock alert — ${variants.length} variant${variants.length !== 1 ? "s" : ""}`, baseTemplate(store, content))
}

export async function sendNewsletterWelcome(data: { to: string; couponCode: string }) {
  const store = await getStoreMeta()
  const content = `
    <h1 style="font-size:22px;font-weight:700;margin-bottom:6px">You're in the club! 🎉</h1>
    <p class="muted">Thanks for subscribing — here's your 5% off code for your first order.</p>
    <hr class="divider">
    <div style="background:#F8F9FA;border-radius:12px;padding:28px;text-align:center;margin:20px 0">
      <div class="label" style="text-align:center">Your code</div>
      <div style="font-size:28px;font-weight:700;font-family:monospace;letter-spacing:3px;margin-top:8px;background:#fff;border:2px dashed #ccc;border-radius:8px;padding:14px 24px;display:inline-block">${data.couponCode}</div>
    </div>
    <p class="muted" style="text-align:center">Valid for one use on your first order. We'll also keep you posted on new drops and exclusive releases.</p>
    <a href="${store.url}/shop" class="btn" style="display:block;text-align:center">Start shopping →</a>`

  await sendMail(data.to, `Here's your 5% off code, ${store.name}`, baseTemplate(store, content))
}

export async function sendOrderDelivered(data: {
  to: string
  customerName: string
  orderNumber: string
  productName: string
}) {
  const store = await getStoreMeta()
  const content = `
    <h1 style="font-size:22px;font-weight:700;margin-bottom:6px">Delivered! 🎉</h1>
    <p class="muted">Hi ${data.customerName}, your order <strong>${data.orderNumber}</strong> has arrived.</p>
    <hr class="divider">
    <h3 style="font-size:13px;font-weight:600;text-transform:uppercase;letter-spacing:1px;color:#888;margin-bottom:12px">Care tips</h3>
    <p>To keep your ${store.name} pieces looking sharp:</p>
    <ul style="margin:12px 0 12px 20px;color:#444;font-size:14px;line-height:1.8">
      <li>Wash cold, inside out, with similar colours</li>
      <li>Dry in the shade — avoid direct sunlight and tumble dryers</li>
      <li>Iron inside out on a low-to-medium heat; dry clean embroidered Panjabi</li>
    </ul>
    <p class="muted">We'd love to hear what you think.</p>
    <a href="${store.url}/account/orders" class="btn">Leave a review →</a>`

  await sendMail(data.to, `Delivered — ${data.orderNumber} has arrived!`, baseTemplate(store, content))
}

export async function sendOrderPartiallyDelivered(data: {
  to: string
  customerName: string
  orderNumber: string
  amountCollected?: number | null
  delivered?: string[]
  returned?: string[]
}) {
  const store = await getStoreMeta()
  const list = (title: string, rows?: string[]) =>
    rows && rows.length
      ? `<p style="margin:14px 0 4px"><strong>${title}</strong></p><ul style="margin:0 0 0 20px;color:#444;font-size:14px;line-height:1.7">${rows
          .map((r) => `<li>${r}</li>`)
          .join("")}</ul>`
      : ""
  const collected =
    data.amountCollected != null && data.amountCollected >= 0
      ? `<p>Amount collected on delivery: <strong>৳${Math.round(data.amountCollected).toLocaleString()}</strong></p>`
      : ""
  const content = `
    <h1 style="font-size:22px;font-weight:700;margin-bottom:6px">Part of your order was delivered</h1>
    <p class="muted">Hi ${data.customerName}, our courier delivered part of order <strong>${data.orderNumber}</strong>. The items you did not accept are on their way back to us.</p>
    ${list("Delivered", data.delivered)}
    ${list("Coming back to us", data.returned)}
    ${collected}
    <p class="muted">We will confirm the final amount for the delivered items shortly. Questions? Just reply to this email.</p>
    <a href="${store.url}/account/orders" class="btn">View my orders →</a>`
  await sendMail(data.to, `Partial delivery — ${data.orderNumber}`, baseTemplate(store, content))
}

export async function sendAdminLowStockAlert(data: {
  productName: string
  sku: string
  size: string
  color: string
  stock: number
  productId: string
}) {
  const store = await getStoreMeta()
  const adminEmail = await getAdminEmail()
  if (!adminEmail) return

  const content = `
    <h1 style="font-size:22px;font-weight:700;margin-bottom:6px">⚠️ Low stock alert</h1>
    <p class="muted">A variant is running low and may need restocking.</p>
    <hr class="divider">
    <div class="grid-2">
      <div><div class="label">Product</div><div class="value">${data.productName}</div></div>
      <div><div class="label">SKU</div><div class="value">${data.sku}</div></div>
    </div>
    <div class="grid-2" style="margin-top:0">
      <div><div class="label">Variant</div><div class="value">${data.size} / ${data.color}</div></div>
      <div><div class="label">Remaining stock</div><div class="value tag-red" style="color:#b91c1c;font-weight:700;font-size:18px">${data.stock}</div></div>
    </div>
    <a href="${store.url}/admin/inventory" class="btn">Go to Inventory →</a>`

  await sendMail(adminEmail, `Low stock: ${data.productName} (${data.size}/${data.color}) — ${data.stock} left`, baseTemplate(store, content))
}

export async function sendAdminDailySummary(d: {
  dateLabel: string
  placed: number
  placedValue: number
  delivered: number
  netSales: number
  pending: number
  partialReview: number
  lowStock: number
  outOfStock: number
}) {
  const store = await getStoreMeta()
  const adminEmail = await getAdminEmail()
  if (!adminEmail) return
  const tk = (n: number) => "৳" + Math.round(n).toLocaleString("en-US")
  const content = `
    <h1 style="font-size:22px;font-weight:700;margin-bottom:6px">Daily summary — ${d.dateLabel}</h1>
    <p class="muted">Yesterday at ${store.name}, plus what needs your attention today.</p>
    <hr class="divider">
    <div class="grid-2">
      <div><div class="label">Orders placed</div><div class="value">${d.placed} (${tk(d.placedValue)})</div></div>
      <div><div class="label">Net sales (delivered)</div><div class="value">${tk(d.netSales)}</div></div>
    </div>
    <div class="grid-2" style="margin-top:0">
      <div><div class="label">Delivered orders</div><div class="value">${d.delivered}</div></div>
      <div><div class="label">Waiting for confirmation</div><div class="value">${d.pending}</div></div>
    </div>
    <div class="grid-2" style="margin-top:0">
      <div><div class="label">Partial deliveries to review</div><div class="value">${d.partialReview}</div></div>
      <div><div class="label">Low / out of stock</div><div class="value">${d.lowStock} / ${d.outOfStock}</div></div>
    </div>
    <a href="${store.url}/admin" class="btn">Open dashboard →</a>`
  await sendMail(adminEmail, `Daily summary — ${d.dateLabel}: ${d.placed} orders, ${tk(d.netSales)} net sales`, baseTemplate(store, content))
}

// ---------------------------------------------------------------------------
// Lifecycle notices: out-for-delivery, payments, loyalty, referral, partner, payouts
// Data-driven so the live sender and the Email Studio preview share one source.
// ---------------------------------------------------------------------------

type NoticeCopy = { subject: string; heading: string; body: string; cta?: { label: string; path: string } }

const taka = (n: number) => `৳${Math.round(n).toLocaleString()}`
const esc = (v: unknown) =>
  String(v ?? "").replace(/[<>&]/g, (c) => (c === "<" ? "&lt;" : c === ">" ? "&gt;" : "&amp;"))

const NOTICES = {
  out_for_delivery: (d: { name: string; orderNumber: string; tracking?: string | null }): NoticeCopy => ({
    subject: `Out for delivery — ${d.orderNumber}`,
    heading: "Your order is out for delivery 🚚",
    body: `<p class="muted">Hi ${esc(d.name)}, order <strong>${esc(d.orderNumber)}</strong> is with our courier and should reach you today. Please keep your phone on.</p>${d.tracking ? `<p>Tracking code: <strong>${esc(d.tracking)}</strong></p>` : ""}`,
    cta: { label: "Track your order", path: "/track" },
  }),
  payment_received: (d: { name: string; orderNumber: string; amount: number; method: string }): NoticeCopy => ({
    subject: `Payment received — ${d.orderNumber}`,
    heading: "Payment received ✅",
    body: `<p class="muted">Hi ${esc(d.name)}, we received your ${esc(d.method)} payment of <strong>${taka(d.amount)}</strong> for order <strong>${esc(d.orderNumber)}</strong>. Thank you!</p>`,
    cta: { label: "View your orders", path: "/account/orders" },
  }),
  payment_failed: (d: { name: string; orderNumber: string; orderId?: string }): NoticeCopy => ({
    subject: `Payment didn't go through — ${d.orderNumber}`,
    heading: "Payment unsuccessful",
    body: `<p class="muted">Hi ${esc(d.name)}, your payment for order <strong>${esc(d.orderNumber)}</strong> could not be completed and you have not been charged. You can retry from your order page or choose Cash on Delivery.</p>`,
    cta: { label: "Retry payment", path: d.orderId ? `/order/${d.orderId}` : "/account/orders" },
  }),
  loyalty_points: (d: { name: string; points: number; balance: number }): NoticeCopy => ({
    subject: `You earned ${d.points} loyalty points`,
    heading: "Loyalty points earned ⭐",
    body: `<p class="muted">Hi ${esc(d.name)}, you earned <strong>${d.points}</strong> points. Your balance is now <strong>${d.balance}</strong> points.</p>`,
    cta: { label: "View your rewards", path: "/account" },
  }),
  loyalty_tier: (d: { name: string; tier: string }): NoticeCopy => ({
    subject: `You've reached ${d.tier} status`,
    heading: `Welcome to ${esc(d.tier)} 🎉`,
    body: `<p class="muted">Hi ${esc(d.name)}, thank you for shopping with us — you've been upgraded to <strong>${esc(d.tier)}</strong>. Enjoy your new benefits.</p>`,
    cta: { label: "See your benefits", path: "/account" },
  }),
  referral_reward: (d: { name: string; friend?: string; reward: string }): NoticeCopy => ({
    subject: "Your referral reward is here",
    heading: "Referral reward unlocked 🎁",
    body: `<p class="muted">Hi ${esc(d.name)}, ${d.friend ? `<strong>${esc(d.friend)}</strong> placed their first order thanks to you. ` : ""}You've earned <strong>${esc(d.reward)}</strong>.</p>`,
    cta: { label: "Use your reward", path: "/shop" },
  }),
  partner_received: (d: { name: string }): NoticeCopy => ({
    subject: "We received your partner application",
    heading: "Application received",
    body: `<p class="muted">Hi ${esc(d.name)}, thanks for applying to partner with us. Our team will review your application and get back to you shortly.</p>`,
  }),
  partner_admin_alert: (d: { name: string; email?: string; phone?: string }): NoticeCopy => ({
    subject: `New partner application — ${d.name}`,
    heading: "New partner application",
    body: `<p class="muted">${esc(d.name)}${d.email ? ` · ${esc(d.email)}` : ""}${d.phone ? ` · ${esc(d.phone)}` : ""} has applied to become a partner.</p>`,
    cta: { label: "Review in admin", path: "/admin/resellers" },
  }),
  partner_approved: (d: { name: string }): NoticeCopy => ({
    subject: "Your partner application is approved",
    heading: "You're in! 🎉",
    body: `<p class="muted">Hi ${esc(d.name)}, your partner application has been approved. You can now sign in to your account to get started.</p>`,
    cta: { label: "Open your account", path: "/account" },
  }),
  partner_rejected: (d: { name: string; reason?: string | null }): NoticeCopy => ({
    subject: "Update on your partner application",
    heading: "Application update",
    body: `<p class="muted">Hi ${esc(d.name)}, thank you for your interest. We aren't able to approve your application at this time.${d.reason ? ` Note from our team: ${esc(d.reason)}` : ""}</p>`,
  }),
  payout_update: (d: { name: string; amount: number; status: string; note?: string | null }): NoticeCopy => ({
    subject: `Payout ${d.status.toLowerCase()} — ${taka(d.amount)}`,
    heading: `Payout ${esc(d.status.toLowerCase())}`,
    body: `<p class="muted">Hi ${esc(d.name)}, your payout request of <strong>${taka(d.amount)}</strong> is now <strong>${esc(d.status.toLowerCase())}</strong>.${d.note ? ` ${esc(d.note)}` : ""}</p>`,
  }),
}

export const NOTICE_KEYS = Object.keys(NOTICES) as (keyof typeof NOTICES)[]
export type NoticeKey = keyof typeof NOTICES

const NOTICE_SAMPLES: { [K in NoticeKey]: Parameters<(typeof NOTICES)[K]>[0] } = {
  out_for_delivery: { name: "Rafiq", orderNumber: "ORD-2026-0001", tracking: "SF123456" },
  payment_received: { name: "Rafiq", orderNumber: "ORD-2026-0001", amount: 2060, method: "bKash" },
  payment_failed: { name: "Rafiq", orderNumber: "ORD-2026-0001" },
  loyalty_points: { name: "Rafiq", points: 120, balance: 480 },
  loyalty_tier: { name: "Rafiq", tier: "Gold" },
  referral_reward: { name: "Rafiq", friend: "Tanvir", reward: "৳200 store credit" },
  partner_received: { name: "Rafiq" },
  partner_admin_alert: { name: "Rafiq Islam", email: "rafiq@example.com", phone: "01700000000" },
  partner_approved: { name: "Rafiq" },
  partner_rejected: { name: "Rafiq", reason: "Please reapply with your shop details." },
  payout_update: { name: "Rafiq", amount: 1500, status: "PAID" },
}

function renderNotice(store: { name: string; url: string }, copy: NoticeCopy) {
  const cta = copy.cta ? `<a href="${store.url}${copy.cta.path}" class="btn">${copy.cta.label} →</a>` : ""
  return {
    subject: copy.subject,
    html: `<h1 style="font-size:22px;font-weight:700;margin-bottom:6px">${copy.heading}</h1><hr class="divider">${copy.body}${cta}`,
  }
}

async function sendNotice<K extends NoticeKey>(to: string | null | undefined, key: K, data: Parameters<(typeof NOTICES)[K]>[0]) {
  if (!to) return
  const store = await getStoreMeta()
  const { subject, html } = renderNotice(store, (NOTICES[key] as (d: typeof data) => NoticeCopy)(data))
  await sendMail(to, subject, baseTemplate(store, html))
}

export const sendOutForDelivery = (d: { to: string; customerName: string; orderNumber: string; trackingNumber?: string | null }) =>
  sendNotice(d.to, "out_for_delivery", { name: d.customerName, orderNumber: d.orderNumber, tracking: d.trackingNumber })
export const sendPaymentReceived = (d: { to: string; customerName: string; orderNumber: string; amount: number; method: string }) =>
  sendNotice(d.to, "payment_received", { name: d.customerName, orderNumber: d.orderNumber, amount: d.amount, method: d.method })
export const sendPaymentFailed = (d: { to: string; customerName: string; orderNumber: string; orderId?: string }) =>
  sendNotice(d.to, "payment_failed", { name: d.customerName, orderNumber: d.orderNumber, orderId: d.orderId })
export const sendLoyaltyPointsEarned = (d: { to: string; customerName: string; points: number; balance: number }) =>
  sendNotice(d.to, "loyalty_points", { name: d.customerName, points: d.points, balance: d.balance })
export const sendLoyaltyTierUpgrade = (d: { to: string; customerName: string; tier: string }) =>
  sendNotice(d.to, "loyalty_tier", { name: d.customerName, tier: d.tier })
export const sendReferralReward = (d: { to: string; customerName: string; friend?: string; reward: string }) =>
  sendNotice(d.to, "referral_reward", { name: d.customerName, friend: d.friend, reward: d.reward })
export const sendPartnerApplicationReceived = (d: { to: string; name: string }) =>
  sendNotice(d.to, "partner_received", { name: d.name })
export async function sendAdminPartnerApplication(d: { name: string; email?: string; phone?: string }) {
  await sendNotice(await getAdminEmail(), "partner_admin_alert", d)
}
export const sendPartnerDecision = (d: { to: string; name: string; approved: boolean; reason?: string | null }) =>
  d.approved
    ? sendNotice(d.to, "partner_approved", { name: d.name })
    : sendNotice(d.to, "partner_rejected", { name: d.name, reason: d.reason })
export const sendPayoutUpdate = (d: { to: string; name: string; amount: number; status: string; note?: string | null }) =>
  sendNotice(d.to, "payout_update", d)

// ---------------------------------------------------------------------------
// Admin Email Studio — preview + test-send support
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// Admin Email Studio — preview + test-send support
// ---------------------------------------------------------------------------

export const EMAIL_TEMPLATE_KEYS = [
  "order_confirmation",
  "shipping_dispatched",
  "order_status_update",
  "order_delivered",
  "return_update",
  "abandoned_cart",
  "review_request",
  "welcome_email",
  "newsletter_welcome",
  "gift_card",
  "store_credit",
  "back_in_stock",
  "admin_new_order",
  "admin_low_stock",
  ...NOTICE_KEYS,
] as const

export type EmailTemplateKey = (typeof EMAIL_TEMPLATE_KEYS)[number]

const DUMMY_ITEMS = [
  { productName: "Premium Essential T-Shirt – Navy", size: "M", color: "Navy", quantity: 1, price: 790 },
  { productName: "Modern Fit Polo – White", size: "L", color: "White", quantity: 1, price: 1190 },
]

// Builds { subject, content } for a given template key using representative
// dummy data — used only for the admin preview/test-send, kept separate
// from the sendX() functions above so a preview can never accidentally
// trigger a real customer-facing side effect (stock decrement, coupon use, etc).
function buildPreview(key: EmailTemplateKey, storeName: string): { subject: string; content: string } {
  switch (key) {
    case "order_confirmation": {
      const itemRows = DUMMY_ITEMS.map((i) => `
        <div class="item-row">
          <div>
            <div style="font-weight:500">${i.productName}</div>
            <div class="muted">${i.size} / ${i.color} &nbsp;×${i.quantity}</div>
          </div>
          <div style="font-weight:500;white-space:nowrap">৳${(i.price * i.quantity).toLocaleString()}</div>
        </div>`).join("")
      return {
        subject: "Order confirmed — ORD-2026-0001",
        content: `
          <h1 style="font-size:22px;font-weight:700;margin-bottom:6px">Order confirmed!</h1>
          <p class="muted">Hi Rafiq, your order has been placed and is being processed.</p>
          <hr class="divider">
          <div class="grid-2">
            <div><div class="label">Order number</div><div class="value">ORD-2026-0001</div></div>
            <div><div class="label">Payment method</div><div class="value">COD</div></div>
          </div>
          <h3 style="font-size:13px;font-weight:600;text-transform:uppercase;letter-spacing:1px;color:#888;margin-bottom:12px">Items ordered</h3>
          ${itemRows}
          <div style="margin-top:16px">
            <div class="total-row"><span>Subtotal</span><span>৳1,980</span></div>
            <div class="total-row"><span>Shipping</span><span>৳80</span></div>
            <div class="total-final"><span>Total</span><span>৳2,060</span></div>
          </div>
          <hr class="divider">
          <h3 style="font-size:13px;font-weight:600;text-transform:uppercase;letter-spacing:1px;color:#888;margin-bottom:12px">Shipping to</h3>
          <p style="font-weight:500">Rafiq Islam</p>
          <p class="muted">01700000000</p>
          <p class="muted">House 12, Road 5, Gulshan</p>
          <p class="muted">Dhaka, Dhaka</p>
          <a href="#" class="btn">Track your order →</a>`,
      }
    }
    case "shipping_dispatched":
      return {
        subject: "Dispatched — ORD-2026-0001 is on the way!",
        content: `
          <h1 style="font-size:22px;font-weight:700;margin-bottom:6px">Your order is on the way!</h1>
          <p class="muted">Hi Rafiq, <strong>ORD-2026-0001</strong> has been dispatched.</p>
          <hr class="divider">
          <div class="grid-2">
            <div><div class="label">Courier</div><div class="value">Steadfast</div></div>
            <div><div class="label">Tracking number</div><div class="value" style="font-family:monospace">SF123456789</div></div>
          </div>
          <a href="#" class="btn">Track shipment →</a>
          <p class="muted" style="margin-top:16px">Delivery typically takes 1–3 business days after dispatch.</p>`,
      }
    case "order_status_update":
      return {
        subject: "Order confirmed — ORD-2026-0001",
        content: `
          <h1 style="font-size:22px;font-weight:700;margin-bottom:6px">Order update</h1>
          <p class="muted">Hi Rafiq, here's an update on <strong>ORD-2026-0001</strong>.</p>
          <hr class="divider">
          <div style="margin:20px 0">
            <div class="label">New status</div>
            <span class="tag tag-green" style="font-size:14px;padding:6px 16px;margin-top:6px;display:inline-block">Order confirmed</span>
          </div>
          <a href="#" class="btn">View order →</a>`,
      }
    case "order_delivered":
      return {
        subject: "Delivered — ORD-2026-0001 has arrived!",
        content: `
          <h1 style="font-size:22px;font-weight:700;margin-bottom:6px">Delivered! 🎉</h1>
          <p class="muted">Hi Rafiq, your order <strong>ORD-2026-0001</strong> has arrived.</p>
          <hr class="divider">
          <h3 style="font-size:13px;font-weight:600;text-transform:uppercase;letter-spacing:1px;color:#888;margin-bottom:12px">Care tips</h3>
          <p>To keep your ${storeName} pieces looking sharp:</p>
          <ul style="margin:12px 0 12px 20px;color:#444;font-size:14px;line-height:1.8">
            <li>Wash cold, inside out, with similar colours</li>
            <li>Dry in the shade — avoid direct sunlight and tumble dryers</li>
            <li>Iron inside out on a low-to-medium heat; dry clean embroidered Panjabi</li>
          </ul>
          <a href="#" class="btn">Leave a review →</a>`,
      }
    case "return_update":
      return {
        subject: "Return approved — ORD-2026-0001",
        content: `
          <h1 style="font-size:22px;font-weight:700;margin-bottom:6px">Return request update</h1>
          <p class="muted">Hi Rafiq, your return request for <strong>ORD-2026-0001</strong> has been updated.</p>
          <hr class="divider">
          <div style="margin:20px 0">
            <span class="tag tag-green" style="font-size:14px;padding:6px 16px;display:inline-block">Return approved</span>
          </div>
          <p><strong>Refund amount:</strong> ৳790</p>
          <a href="#" class="btn">View order →</a>`,
      }
    case "abandoned_cart": {
      const itemRows = DUMMY_ITEMS.map((i) => `
        <div class="item-row">
          <div style="flex:1">
            <div style="font-weight:500">${i.productName}</div>
            <div class="muted">${i.size} / ${i.color} &nbsp;×${i.quantity}</div>
          </div>
          <div style="font-weight:500">৳${(i.price * i.quantity).toLocaleString()}</div>
        </div>`).join("")
      return {
        subject: `Your bag is waiting — complete your ${storeName} order`,
        content: `
          <h1 style="font-size:22px;font-weight:700;margin-bottom:6px">You left something behind</h1>
          <p class="muted">Hi Rafiq, you left 2 items in your bag.</p>
          <hr class="divider">
          ${itemRows}
          <div class="total-final" style="margin-top:16px"><span>Total</span><span>৳1,980</span></div>
          <a href="#" class="btn">Complete your order →</a>`,
      }
    }
    case "review_request":
      return {
        subject: "How was your Premium Essential T-Shirt?",
        content: `
          <h1 style="font-size:22px;font-weight:700;margin-bottom:6px">How was your Premium Essential T-Shirt?</h1>
          <p class="muted">Hi Rafiq, we hope you're loving order <strong>ORD-2026-0001</strong>.</p>
          <hr class="divider">
          <p>Would you mind leaving a quick review? It helps other customers and supports our small team.</p>
          <a href="#" class="btn">Leave a review →</a>`,
      }
    case "welcome_email":
      return {
        subject: `Welcome to ${storeName}`,
        content: `
          <h1 style="font-size:22px;font-weight:700;margin-bottom:6px">Welcome to ${storeName}</h1>
          <p class="muted">Hi Rafiq, your account is ready.</p>
          <hr class="divider">
          <p>Explore the latest drops, save your favourites, and track your orders — all from one place.</p>
          <a href="#" class="btn">Start shopping →</a>`,
      }
    case "newsletter_welcome":
      return {
        subject: `Here's your 5% off code, ${storeName}`,
        content: `
          <h1 style="font-size:22px;font-weight:700;margin-bottom:6px">You're in the club! 🎉</h1>
          <p class="muted">Thanks for subscribing — here's your 5% off code for your first order.</p>
          <hr class="divider">
          <div style="background:#F8F9FA;border-radius:12px;padding:28px;text-align:center;margin:20px 0">
            <div class="label" style="text-align:center">Your code</div>
            <div style="font-size:28px;font-weight:700;font-family:monospace;letter-spacing:3px;margin-top:8px;background:#fff;border:2px dashed #ccc;border-radius:8px;padding:14px 24px;display:inline-block">WELCOME5</div>
          </div>
          <p class="muted" style="text-align:center">Valid for one use on your first order.</p>
          <a href="#" class="btn" style="display:block;text-align:center">Start shopping →</a>`,
      }
    case "gift_card":
      return {
        subject: `Nadia sent you a ৳1,000 ${storeName} gift card`,
        content: `
          <h1 style="font-size:22px;font-weight:700;margin-bottom:6px">You've received a gift card!</h1>
          <p class="muted"><strong>Nadia</strong> sent you a ${storeName} gift card.</p>
          <div class="alert" style="margin:20px 0;font-style:italic">"Happy birthday! Treat yourself."</div>
          <div style="background:#F8F9FA;border-radius:12px;padding:28px;text-align:center;margin:20px 0">
            <div class="label" style="text-align:center">Gift card value</div>
            <div style="font-size:40px;font-weight:700;margin:8px 0">৳1,000</div>
            <div class="label" style="text-align:center;margin-top:16px">Redemption code</div>
            <div style="font-size:24px;font-weight:700;font-family:monospace;letter-spacing:3px;margin-top:4px;background:#fff;border:2px dashed #ccc;border-radius:8px;padding:12px 24px;display:inline-block">BINDU-GIFT</div>
          </div>
          <a href="#" class="btn" style="display:block;text-align:center">Start shopping →</a>`,
      }
    case "store_credit":
      return {
        subject: "৳500 store credit added to your account",
        content: `
          <h1 style="font-size:22px;font-weight:700;margin-bottom:6px">Store credit added!</h1>
          <p class="muted">Hi Rafiq, you've received store credit.</p>
          <hr class="divider">
          <div class="grid-2">
            <div><div class="label">Amount added</div><div class="value tag-green" style="font-size:18px;font-weight:700;color:#3b6d11">+৳500</div></div>
            <div><div class="label">New balance</div><div class="value" style="font-size:18px;font-weight:700">৳500</div></div>
          </div>
          <p class="muted" style="margin-top:12px">Reason: Return refund</p>
          <a href="#" class="btn">Use your credit →</a>`,
      }
    case "back_in_stock":
      return {
        subject: "Back in stock: Premium Essential T-Shirt – Navy",
        content: `
          <h1 style="font-size:22px;font-weight:700;margin-bottom:6px">Back in stock!</h1>
          <p class="muted">Good news — an item on your watchlist just came back.</p>
          <hr class="divider">
          <div style="margin:20px 0">
            <div style="font-size:18px;font-weight:600">Premium Essential T-Shirt – Navy</div>
            <div class="muted" style="margin-top:4px">Size M</div>
          </div>
          <a href="#" class="btn">Shop now →</a>`,
      }
    case "admin_new_order": {
      const itemRows = DUMMY_ITEMS.map((i) => `
        <div class="item-row">
          <div>
            <div style="font-weight:500">${i.productName}</div>
            <div class="muted">${i.size} / ${i.color} &nbsp;×${i.quantity}</div>
          </div>
          <div style="font-weight:500;white-space:nowrap">৳${(i.price * i.quantity).toLocaleString()}</div>
        </div>`).join("")
      return {
        subject: "New order — ORD-2026-0001 (৳2,060)",
        content: `
          <h1 style="font-size:22px;font-weight:700;margin-bottom:6px">New order received</h1>
          <p class="muted">A new order just landed in your store.</p>
          <hr class="divider">
          <div class="grid-2">
            <div><div class="label">Order number</div><div class="value">ORD-2026-0001</div></div>
            <div><div class="label">Payment</div><div class="value">COD</div></div>
          </div>
          <div class="grid-2" style="margin-top:0">
            <div><div class="label">Customer</div><div class="value">Rafiq Islam</div></div>
            <div><div class="label">Phone</div><div class="value">01700000000</div></div>
          </div>
          <h3 style="font-size:13px;font-weight:600;text-transform:uppercase;letter-spacing:1px;color:#888;margin:20px 0 12px">Items</h3>
          ${itemRows}
          <div style="margin-top:16px"><div class="total-final"><span>Total</span><span>৳2,060</span></div></div>
          <a href="#" class="btn">View in admin →</a>`,
      }
    }
    case "admin_low_stock":
      return {
        subject: "Low stock: Premium Essential T-Shirt – Navy (M/Black) — 2 left",
        content: `
          <h1 style="font-size:22px;font-weight:700;margin-bottom:6px">⚠️ Low stock alert</h1>
          <p class="muted">A variant is running low and may need restocking.</p>
          <hr class="divider">
          <div class="grid-2">
            <div><div class="label">Product</div><div class="value">Premium Essential T-Shirt – Navy</div></div>
            <div><div class="label">SKU</div><div class="value">BPT-NVY-M</div></div>
          </div>
          <div class="grid-2" style="margin-top:0">
            <div><div class="label">Variant</div><div class="value">M / Navy</div></div>
            <div><div class="label">Remaining stock</div><div class="value tag-red" style="color:#b91c1c;font-weight:700;font-size:18px">2</div></div>
          </div>
          <a href="#" class="btn">Go to Inventory →</a>`,
      }
    default: {
      const copy = (NOTICES[key] as (d: any) => NoticeCopy)(NOTICE_SAMPLES[key])
      return { subject: copy.subject, content: renderNotice({ name: storeName, url: "#" }, copy).html }
    }
  }
}

export async function renderTemplatePreview(key: EmailTemplateKey): Promise<{ subject: string; html: string }> {
  const store = await getStoreMeta()
  const { subject, content } = buildPreview(key, store.name)
  return { subject, html: baseTemplate(store, content) }
}

export async function sendTemplatePreviewTo(key: EmailTemplateKey, to: string): Promise<void> {
  const { subject, html } = await renderTemplatePreview(key)
  await sendMail(to, `[Test] ${subject}`, html)
}

export async function sendOrderMessageNotification({
  to,
  customerName,
  orderNumber,
  orderId,
  message,
}: {
  to: string
  customerName: string
  orderNumber: string
  orderId: string
  message: string
}) {
  const store = await getStoreMeta()
  const orderUrl = `${store.url}/order/${orderId}`
  const content = `
    <h2 style="font-size:20px;font-weight:700;margin-bottom:12px;color:#071B3B;">Update on your Order #${orderNumber}</h2>
    <p style="margin-bottom:16px;color:#555;">Hello ${customerName || "Customer"},</p>
    <p style="margin-bottom:20px;color:#555;">Our customer care team has left a message regarding your order:</p>
    <div style="background:#F8F9FA;border-left:4px solid #FF6A00;padding:16px;margin-bottom:24px;border-radius:4px;color:#222;font-style:italic;line-height:1.6;">
      "${message}"
    </div>
    <div style="text-align:center;margin:32px 0;">
      <a href="${orderUrl}" style="background:#FF6A00;color:#fff;padding:12px 24px;text-decoration:none;font-weight:600;display:inline-block;">View Order & Reply</a>
    </div>
  `
  await sendMail(to, `Update on Order #${orderNumber} - ${store.name}`, baseTemplate(store, content)).catch((err) => {
    console.error("[sendOrderMessageNotification] error:", err)
  })
}

export async function sendAdminContactMessageAlert({
  name,
  email,
  subject,
  message,
}: {
  name: string
  email: string
  subject?: string | null
  message: string
}) {
  const store = await getStoreMeta()
  const adminEmail = await getAdminEmail(store.email)
  const content = `
    <h2 style="font-size:20px;font-weight:700;margin-bottom:12px;color:#071B3B;">New Contact Form Message</h2>
    <p style="margin-bottom:12px;color:#555;">You received a new inquiry from the website contact form:</p>
    <div style="background:#F8F9FA;border-left:4px solid #FF6A00;padding:16px;margin-bottom:20px;border-radius:4px;color:#222;">
      <p style="margin-bottom:6px;"><strong>From:</strong> ${name} &lt;${email}&gt;</p>
      ${subject ? `<p style="margin-bottom:6px;"><strong>Subject:</strong> ${subject}</p>` : ""}
      <p style="margin-top:10px;font-style:italic;line-height:1.6;">"${message}"</p>
    </div>
    <p style="color:#666;font-size:13px;">You can view and reply to this message directly in the Admin Contact Inbox.</p>
  `
  await sendMail(adminEmail, `New Inquiry: ${subject || name} - ${store.name}`, baseTemplate(store, content)).catch((err) => {
    console.error("[sendAdminContactMessageAlert] error:", err)
  })
}

export async function sendContactReply({
  to,
  customerName,
  subject,
  replyMessage,
  originalMessage,
}: {
  to: string
  customerName: string
  subject?: string | null
  replyMessage: string
  originalMessage?: string | null
}) {
  const store = await getStoreMeta()
  const content = `
    <h2 style="font-size:20px;font-weight:700;margin-bottom:12px;color:#071B3B;">Response to your inquiry</h2>
    <p style="margin-bottom:16px;color:#555;">Hello ${customerName || "Customer"},</p>
    <p style="margin-bottom:20px;color:#555;">Thank you for contacting ${store.name}. Here is a response from our team:</p>
    <div style="background:#F8F9FA;border-left:4px solid #FF6A00;padding:16px;margin-bottom:24px;border-radius:4px;color:#222;line-height:1.6;white-space:pre-wrap;">
${replyMessage}
    </div>
    ${originalMessage ? `
    <p style="color:#999;font-size:11px;text-transform:uppercase;letter-spacing:0.05em;margin-bottom:8px;">Your original message</p>
    <div style="border-left:3px solid #e5e2db;padding:12px 16px;margin-bottom:20px;color:#888;font-size:13px;line-height:1.6;white-space:pre-wrap;">
${originalMessage}
    </div>` : ""}
    <p style="color:#777;font-size:12px;">If you have any further questions, feel free to reply directly to this email.</p>
  `
  await sendMail(to, `Re: ${subject || "Your inquiry with " + store.name}`, baseTemplate(store, content)).catch((err) => {
    console.error("[sendContactReply] error:", err)
  })
}

export async function sendContactConfirmation({
  to,
  customerName,
  subject,
  message,
}: {
  to: string
  customerName: string
  subject?: string | null
  message: string
}) {
  const store = await getStoreMeta()
  const content = `
    <h2 style="font-size:20px;font-weight:700;margin-bottom:12px;color:#071B3B;">We've received your message</h2>
    <p style="margin-bottom:16px;color:#555;">Hello ${customerName || "there"},</p>
    <p style="margin-bottom:20px;color:#555;">Thanks for reaching out to ${store.name}. Our team will get back to you shortly -- here's a copy of what you sent:</p>
    <div style="background:#F8F9FA;border-left:4px solid #FF6A00;padding:16px;margin-bottom:20px;border-radius:4px;color:#222;line-height:1.6;">
      ${subject ? `<p style="margin-bottom:6px;"><strong>Subject:</strong> ${subject}</p>` : ""}
      <p style="margin-top:10px;white-space:pre-wrap;">${message}</p>
    </div>
    <p style="color:#777;font-size:12px;">No need to send this again -- we typically reply within 1-2 business days.</p>
  `
  await sendMail(to, `We got your message — ${store.name}`, baseTemplate(store, content)).catch((err) => {
    console.error("[sendContactConfirmation] error:", err)
  })
}

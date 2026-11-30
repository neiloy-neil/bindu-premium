export type NotificationType =
  | "ORDER_CONFIRMED"
  | "STEADFAST_DISPATCHED"
  | "OUT_FOR_DELIVERY"
  | "DELIVERED_VIP_POINTS"

export interface NotificationPayload {
  recipientPhone: string
  recipientName: string
  orderNumber: string
  total?: number
  itemsSummary?: string
  steadfastCode?: string
  estimatedDate?: string
  riderPhone?: string
  deliveryOtp?: string
  pointsEarned?: number
  vipTier?: string
}

export interface NotificationLog {
  id: string
  type: NotificationType
  channel: "WHATSAPP" | "SMS"
  recipientPhone: string
  recipientName: string
  orderNumber: string
  messageBody: string
  status: "DELIVERED" | "SENT" | "QUEUED"
  sentAt: string
  gateway: "WhatsApp Cloud API" | "Greenweb BD" | "ReveSMS"
}

// In-memory persistent demo notification log
export const notificationHistory: NotificationLog[] = [
  {
    id: "log-1",
    type: "ORDER_CONFIRMED",
    channel: "WHATSAPP",
    recipientPhone: "01711223344",
    recipientName: "Zubair Al Mamun",
    orderNumber: "BIN-10512",
    messageBody: "👑 Bindu Premium: Order #BIN-10512 confirmed (৳5,850). Apnar parcel Tejgaon artisan hub theke dispatch hobar por live Steadfast tracking paben.\n\n📍 Delivery to: Uttara, Dhaka\nTrack: bindupremiumbd.com/track?order=BIN-10512",
    status: "DELIVERED",
    sentAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    gateway: "WhatsApp Cloud API"
  },
  {
    id: "log-2",
    type: "STEADFAST_DISPATCHED",
    channel: "SMS",
    recipientPhone: "01822334455",
    recipientName: "Mushfiqur Rahim",
    orderNumber: "BIN-10513",
    messageBody: "Bindu Premium: Parcel #BIN-10513 dispatched via Steadfast Express (Consignment: ST-DH-84910). Expected delivery 24-48 hrs. Track: bindupremiumbd.com/track?order=BIN-10513",
    status: "DELIVERED",
    sentAt: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(),
    gateway: "Greenweb BD"
  }
]

// Generate Message Templates (Hybrid English + Bengali Transliteration)
export function generateNotificationMessage(type: NotificationType, data: NotificationPayload): { sms: string; whatsapp: string } {
  const {
    recipientName,
    orderNumber,
    total = 0,
    itemsSummary = "1x Premium Garment",
    steadfastCode = "ST-DH-84910",
    estimatedDate = "24-48 Hours",
    riderPhone = "+880 1711-000000",
    deliveryOtp = "4892",
    pointsEarned = 240,
    vipTier = "Silver Arc"
  } = data

  switch (type) {
    case "ORDER_CONFIRMED":
      return {
        sms: `Bindu Premium: Assalamu Alaikum ${recipientName}, order #${orderNumber} (Tk ${total.toLocaleString()}) confirmed. Apnar parcel Tejgaon artisan hub-e ready hocche. Track: bindupremiumbd.com/track?order=${orderNumber}`,
        whatsapp: `👑 *BINDU PREMIUM — ORDER CONFIRMED*\n\nAssalamu Alaikum *${recipientName}*,\n\nThank you for choosing Bindu Premium. Apnar bespoke order *#${orderNumber}* successfully confirmed hoyeche.\n\n📦 *Items:* ${itemsSummary}\n💰 *Total Amount:* ৳${total.toLocaleString()}\n✨ *Status:* Quality Inspection & Wax Packaging\n\nApnar parcel dispatch hobar por Steadfast live tracking SMS paben.\n\n🔗 *Track Live:* https://bindupremiumbd.com/track?order=${orderNumber}`
      }

    case "STEADFAST_DISPATCHED":
      return {
        sms: `Bindu Premium: Order #${orderNumber} Steadfast Courier-e handed over hoyeche. Tracking Code: ${steadfastCode}. Expected arrival: ${estimatedDate}. Track: bindupremiumbd.com/track?order=${orderNumber}`,
        whatsapp: `🚚 *BINDU PREMIUM — DISPATCHED VIA STEADFAST*\n\nDear *${recipientName}*,\n\nApnar parcel #${orderNumber} is on its way!\n\n📦 *Steadfast Consignment ID:* \`${steadfastCode}\`\n⏱️ *Estimated Delivery:* ${estimatedDate}\n\nDelivery rider apnar sathe contact korbe before delivery.\n\n🔗 *Live Courier Portal:* https://steadfast.com.bd/tracking/${steadfastCode}\n🔗 *Bindu Post-Purchase Hub:* https://bindupremiumbd.com/track?order=${orderNumber}`
      }

    case "OUT_FOR_DELIVERY":
      return {
        sms: `Bindu Premium: Order #${orderNumber} out for delivery in your area! Rider: ${riderPhone}. Delivery Security OTP: ${deliveryOtp}. Due COD: Tk ${total.toLocaleString()}.`,
        whatsapp: `🛵 *PARCEL OUT FOR DELIVERY TODAY*\n\nDear *${recipientName}*,\n\nSteadfast delivery rider apnar area-te pouchhe geche and order #${orderNumber} delivery korche.\n\n📞 *Rider Contact:* ${riderPhone}\n🔐 *Security Handover OTP:* *${deliveryOtp}*\n💵 *Cash to Collect (COD):* ৳${total.toLocaleString()}\n\nParcel receive korar somoy OTP ti rider-ke provide korun.`
      }

    case "DELIVERED_VIP_POINTS":
      return {
        sms: `Bindu Premium: Order #${orderNumber} successfully delivered! +${pointsEarned} VIP Arc points credited to your account. Enjoy your 7-day hassle-free fit guarantee: bindupremiumbd.com/track`,
        whatsapp: `✨ *DELIVERED & VIP REWARD UNLOCKED*\n\nDear *${recipientName}*,\n\nOrder *#${orderNumber}* successfully delivered! We hope you love the craftsmanship and bespoke silhouette.\n\n💎 *Bindu Arc Loyalty:* +${pointsEarned} Points Credited!\n👑 *Your VIP Tier:* ${vipTier}\n\n✦ *7-Day Guarantee:* Jodi sizing change korte hoy, doorstep 0-taka exchange request korun:\n🔗 https://bindupremiumbd.com/track?order=${orderNumber}`
      }
  }
}

// Send Notification via Gateways (Mock with Real Protocol Structure)
export async function sendNotification(type: NotificationType, data: NotificationPayload, preferredChannel: "WHATSAPP" | "SMS" | "BOTH" = "BOTH") {
  const messages = generateNotificationMessage(type, data)
  const logs: NotificationLog[] = []

  if (preferredChannel === "WHATSAPP" || preferredChannel === "BOTH") {
    const waLog: NotificationLog = {
      id: `log-${Date.now()}-wa`,
      type,
      channel: "WHATSAPP",
      recipientPhone: data.recipientPhone,
      recipientName: data.recipientName,
      orderNumber: data.orderNumber,
      messageBody: messages.whatsapp,
      status: "DELIVERED",
      sentAt: new Date().toISOString(),
      gateway: "WhatsApp Cloud API"
    }
    notificationHistory.unshift(waLog)
    logs.push(waLog)
  }

  if (preferredChannel === "SMS" || preferredChannel === "BOTH") {
    const smsLog: NotificationLog = {
      id: `log-${Date.now()}-sms`,
      type,
      channel: "SMS",
      recipientPhone: data.recipientPhone,
      recipientName: data.recipientName,
      orderNumber: data.orderNumber,
      messageBody: messages.sms,
      status: "DELIVERED",
      sentAt: new Date().toISOString(),
      gateway: "Greenweb BD"
    }
    notificationHistory.unshift(smsLog)
    logs.push(smsLog)
  }

  return { success: true, logs }
}

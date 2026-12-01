import { NextRequest, NextResponse, after } from "next/server"
import { APP_URL } from "@/lib/appUrl"
import prisma from "@/lib/prisma"
import { notifyPaymentReceived, notifyPaymentFailed } from "@/lib/paymentNotices"
import { awardPoints } from "@/lib/loyalty"
import { processReferral } from "@/lib/referral"
import { activateGiftCardOrder } from "@/lib/activateGiftCardOrder"
import { validateSslPayment } from "@/lib/sslcommerz"

export async function POST(req: NextRequest) {
  const form = await req.formData()
  const val_id = form.get("val_id") as string
  const tran_id = form.get("tran_id") as string
  const orderId = form.get("value_a") as string
  const status = form.get("status") as string

  const siteUrl = APP_URL

  if (status !== "VALID" && status !== "VALIDATED") {
    return NextResponse.redirect(`${siteUrl}/checkout?ssl=fail`, 303)
  }

  // Validate with SSLCommerz: status, currency, transaction and amount must match this order
  const order = await prisma.order.findUnique({ where: { id: orderId } })
  if (!order || !(await validateSslPayment(val_id, order))) {
    return NextResponse.redirect(`${siteUrl}/checkout?ssl=fail`, 303)
  }

  {
    await prisma.order.update({
      where: { id: orderId },
      data: {
        status: "CONFIRMED",
        paymentStatus: "PAID",
        payment: {
          upsert: {
            where: { orderId },
            create: { method: "SSLCOMMERZ", status: "PAID", amount: order.total, transactionId: tran_id },
            update: { status: "PAID", transactionId: tran_id },
          },
        },
      },
    })

    if (order.userId) {
      awardPoints(order.userId, orderId, Number(order.total)).catch(() => {})
      const referralCode = (order.customFields as any)?._referralCode as string | undefined
      if (referralCode) {
        processReferral(order.userId, referralCode, orderId).catch(() => {})
      }
    }

    after(() => activateGiftCardOrder(orderId).catch(console.error))
    after(() => notifyPaymentReceived(orderId))
  }

  return NextResponse.redirect(`${siteUrl}/order/${orderId}?ssl=success`, 303)
}

import { NextResponse, after } from "next/server"
import prisma from "@/lib/prisma"
import { notifyPaymentReceived, notifyPaymentFailed } from "@/lib/paymentNotices"
import { executePayment } from "@/lib/bkash"
import { awardPoints } from "@/lib/loyalty"
import { processReferral } from "@/lib/referral"
import { activateGiftCardOrder } from "@/lib/activateGiftCardOrder"
import { APP_URL } from "@/lib/appUrl"

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url)
    const paymentID = searchParams.get("paymentID")
    const status = searchParams.get("status")
    const orderId = searchParams.get("orderId") // Note: we passed orderId in callbackURL

    const appUrl = APP_URL

    if (!paymentID || !orderId) {
      return NextResponse.redirect(`${appUrl}/order/unknown?payment=failed`)
    }

    if (status !== "success") {
      if (status === "failure") after(() => notifyPaymentFailed(orderId))
      return NextResponse.redirect(`${appUrl}/order/${orderId}?payment=failed`)
    }

    // Execute the payment
    const bkashData = await executePayment(paymentID)

    if (bkashData.statusCode && bkashData.statusCode !== "0000") {
      // Payment execution failed or was already executed (helper skips orders that are already paid)
      after(() => notifyPaymentFailed(orderId))
      return NextResponse.redirect(`${appUrl}/order/${orderId}?payment=failed`)
    }

    // Success! Update DB.
    const trxID = bkashData.trxID

    const existingPayment = await prisma.payment.findUnique({ where: { orderId } })
    const isDeposit = (existingPayment?.gatewayResponse as any)?.isDeposit === true

    await prisma.payment.update({
      where: { orderId: orderId },
      data: {
        status: "PAID",
        transactionId: trxID,
        paidAt: new Date(),
        gatewayResponse: bkashData,
      }
    })

    const order = await prisma.order.update({
      where: { id: orderId },
      data: isDeposit
        ? {
            depositPaid: true,
            paymentStatus: "PARTIAL", // remainder still due via COD
            status: "CONFIRMED",
          }
        : {
            paymentStatus: "PAID",
            status: "CONFIRMED", // Auto-confirm paid orders
          },
      select: { userId: true, total: true, customFields: true },
    })

    await prisma.orderStatusLog.create({
      data: {
        orderId: orderId,
        status: "CONFIRMED",
        note: isDeposit
          ? `Advance payment received. bKash TrxID: ${trxID}`
          : `Payment successful. bKash TrxID: ${trxID}`,
      }
    })

    // Loyalty points are earned on full payment only — a deposit isn't the final sale value.
    if (!isDeposit && order.userId) {
      try {
        await awardPoints(order.userId, orderId, Number(order.total))
      } catch (err) {
        console.error("Failed to award loyalty points:", err)
      }
      // Process referral reward if a referral code was stored on this order
      const referralCode = (order.customFields as any)?._referralCode as string | undefined
      if (referralCode) {
        processReferral(order.userId, referralCode, orderId).catch(() => {})
      }
    }

    if (!isDeposit) {
      after(() => notifyPaymentReceived(orderId))
      after(() => activateGiftCardOrder(orderId).catch(console.error))
    }

    return NextResponse.redirect(`${appUrl}/order/${orderId}?payment=success`)
  } catch (error: any) {
    console.error("bKash callback error", error)
    // fallback redirect
    const { searchParams } = new URL(req.url)
    const orderId = searchParams.get("orderId") || "unknown"
    const appUrl = APP_URL
    return NextResponse.redirect(`${appUrl}/order/${orderId}?payment=failed`)
  }
}

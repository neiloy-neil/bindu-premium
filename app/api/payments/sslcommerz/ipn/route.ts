import { NextRequest, NextResponse, after } from "next/server"
import prisma from "@/lib/prisma"
import { notifyPaymentReceived, notifyPaymentFailed } from "@/lib/paymentNotices"
import { validateSslPayment } from "@/lib/sslcommerz"

// IPN — server-to-server payment notification (fallback if redirect fails)
export async function POST(req: NextRequest) {
  const form = await req.formData()
  const val_id = form.get("val_id") as string
  const tran_id = form.get("tran_id") as string
  const orderId = form.get("value_a") as string
  const status = form.get("status") as string

  if (status !== "VALID" && status !== "VALIDATED") {
    return NextResponse.json({ ok: false })
  }

  const order = await prisma.order.findUnique({ where: { id: orderId } })
  if (!order || !(await validateSslPayment(val_id, order))) {
    return NextResponse.json({ ok: false })
  }
  if (order.paymentStatus !== "PAID") {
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
    after(() => notifyPaymentReceived(orderId))
  }

  return NextResponse.json({ ok: true })
}

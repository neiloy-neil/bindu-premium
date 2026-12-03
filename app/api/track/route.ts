import { NextRequest, NextResponse } from "next/server"
import prisma from "@/lib/prisma"


export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const query = searchParams.get("query")?.trim()

  if (!query) {
    return NextResponse.json({ error: "Order number or phone number is required" }, { status: 400 })
  }

  const cleanPhone = query.replace(/\D/g, "").slice(-11)

  try {
    const isPhone = /^(?:\+88|88)?01[3-9]\d{8}$/.test(query.replace(/\s+/g, ""))

    let orders: any[] = []

    if (isPhone) {
      orders = await prisma.order.findMany({
        where: {
          shippingPhone: { contains: cleanPhone }
        },
        include: {
          items: {
            include: {
              product: {
                include: {
                  images: { orderBy: { sortOrder: "asc" }, take: 1 }
                }
              },
              variant: true
            }
          },
          delivery: true,
          payment: true,
          statusLogs: { orderBy: { createdAt: "asc" } }
        },
        orderBy: { createdAt: "desc" },
        take: 5
      })
    } else {
      const order = await prisma.order.findFirst({
        where: {
          OR: [
            { orderNumber: { equals: query, mode: "insensitive" } },
            { id: query }
          ]
        },
        include: {
          items: {
            include: {
              product: {
                include: {
                  images: { orderBy: { sortOrder: "asc" }, take: 1 }
                }
              },
              variant: true
            }
          },
          delivery: true,
          payment: true,
          statusLogs: { orderBy: { createdAt: "asc" } }
        }
      })

      if (order) orders = [order]
    }

    if (!orders || orders.length === 0) {
      return NextResponse.json(
        { error: `No active shipment found matching "${query}". Please check your order number or phone number.` },
        { status: 404 }
      )
    }

    const windowRow = await prisma.setting.findUnique({ where: { key: "exchange_window_days" } }).catch(() => null)
    const windowDaysNum = Number(windowRow?.value)
    const exchangeWindowDays = Number.isFinite(windowDaysNum) && windowDaysNum > 0 ? windowDaysNum : 7

    // Enhance orders with courier tracking URLs and delivery stages
    const enrichedOrders = orders.map((ord) => {
      const isDelivered = ord.status === "DELIVERED" || ord.status === "PARTIALLY_DELIVERED"
      const deliveryDate = ord.updatedAt
      const daysSinceDelivery = Math.floor((Date.now() - new Date(deliveryDate).getTime()) / (1000 * 60 * 60 * 24))
      const isEligibleForExchange = isDelivered ? daysSinceDelivery <= exchangeWindowDays : true

      // Courier details only exist once the parcel is really booked; never invent a courier or consignment id.
      const d = ord.delivery
      const consignmentId = d?.consignmentId || null
      const courierName = d?.courier && d.courier !== "SELF" ? d.courier : null
      const trackingUrl =
        courierName === "STEADFAST" && (d?.trackingCode || consignmentId)
          ? `https://steadfast.com.bd/t/${d?.trackingCode || consignmentId}`
          : courierName === "PATHAO" && consignmentId
            ? `https://merchant.pathao.com/tracking?consignment_id=${consignmentId}`
            : null

      return {
        id: ord.id,
        orderNumber: ord.orderNumber,
        status: ord.status,
        createdAt: ord.createdAt,
        total: Number(ord.total),
        paymentMethod: ord.paymentMethod,
        paymentStatus: ord.paymentStatus,
        shippingName: ord.shippingName,
        shippingPhone: ord.shippingPhone,
        shippingAddress: ord.shippingAddress,
        shippingArea: ord.shippingArea,
        shippingDistrict: ord.shippingDistrict,
        shippingDivision: ord.shippingDivision,
        courier: {
          name: courierName,
          consignmentId,
          trackingUrl,
          estimatedDays: ord.shippingDivision?.toLowerCase() === "dhaka" ? "24-48 Hours" : "2-4 Business Days",
        },
        items: ord.items.map((it: any) => ({
          id: it.id,
          productName: it.productName,
          size: it.size,
          color: it.color,
          quantity: it.quantity,
          price: Number(it.price),
          image: it.product?.images?.[0]?.url || "/placeholder.svg",
          productId: it.productId,
          variantId: it.variantId
        })),
        isEligibleForExchange,
        exchangeWindowDays,
        daysRemainingForExchange: Math.max(0, exchangeWindowDays - daysSinceDelivery)
      }
    })

    return NextResponse.json({
      success: true,
      orders: enrichedOrders
    })
  } catch (error) {
    console.error("[track] lookup failed:", error)
    return NextResponse.json({ error: "Tracking is temporarily unavailable. Please try again in a moment." }, { status: 503 })
  }
}

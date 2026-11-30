import prisma from "@/lib/prisma"
import { DispatchClient } from "./DispatchClient"
import PageHeader from "@/components/admin/PageHeader"

// Fallback demo orders for testing & offline mode
const FALLBACK_DISPATCH_ORDERS = [
  {
    id: "ord-dispatch-1",
    orderNumber: "BIN-10512",
    createdAt: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString(),
    status: "CONFIRMED",
    shippingName: "Zubair Al Mamun",
    shippingPhone: "01711223344",
    shippingAddress: "House 18, Road 4, Sector 3, Uttara",
    shippingArea: "Uttara",
    shippingDistrict: "Dhaka",
    shippingDivision: "Dhaka",
    paymentMethod: "COD",
    paymentStatus: "UNPAID",
    total: 5850,
    cogs: 2100,
    items: [
      { id: "it-1", productName: "Royal Jacquard Silk Panjabi - Navy", size: "42", quantity: 1, price: 5450, cogs: 1950 },
      { id: "it-2", productName: "Complimentary Royal Navy Gift Box", size: "One Size", quantity: 1, price: 400, cogs: 150 }
    ],
    delivery: null
  },
  {
    id: "ord-dispatch-2",
    orderNumber: "BIN-10513",
    createdAt: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(),
    status: "CONFIRMED",
    shippingName: "Mushfiqur Rahim",
    shippingPhone: "01822334455",
    shippingAddress: "House 5, Road 27, Block A, Nasirabad",
    shippingArea: "Nasirabad",
    shippingDistrict: "Chattogram",
    shippingDivision: "Chattogram",
    paymentMethod: "COD",
    paymentStatus: "UNPAID",
    total: 4800,
    cogs: 1650,
    items: [
      { id: "it-3", productName: "Supima Cotton 240 GSM Polo - White", size: "L", quantity: 2, price: 2400, cogs: 825 }
    ],
    delivery: null
  },
  {
    id: "ord-dispatch-3",
    orderNumber: "BIN-10514",
    createdAt: new Date(Date.now() - 8 * 60 * 60 * 1000).toISOString(),
    status: "CONFIRMED",
    shippingName: "Dr. Ashfaqur Rahman",
    shippingPhone: "01933445566",
    shippingAddress: "Bespoke Villa, Upashahar Block B",
    shippingArea: "Upashahar",
    shippingDistrict: "Sylhet",
    shippingDivision: "Sylhet",
    paymentMethod: "UDDOKTAPAY",
    paymentStatus: "PAID",
    total: 9200,
    cogs: 3200,
    items: [
      { id: "it-4", productName: "Imperial Embroidered Festive Panjabi", size: "44", quantity: 1, price: 6800, cogs: 2400 },
      { id: "it-5", productName: "Supima Luxury Polo - Emerald", size: "XL", quantity: 1, price: 2400, cogs: 800 }
    ],
    delivery: null
  },
  {
    id: "ord-dispatch-4",
    orderNumber: "BIN-10508",
    createdAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
    status: "SHIPPED",
    shippingName: "Sadman Sakib",
    shippingPhone: "01755667788",
    shippingAddress: "House 9, Road 12, Dhanmondi",
    shippingArea: "Dhanmondi",
    shippingDistrict: "Dhaka",
    shippingDivision: "Dhaka",
    paymentMethod: "COD",
    paymentStatus: "UNPAID",
    total: 6200,
    cogs: 2200,
    items: [
      { id: "it-6", productName: "Heritage Fine Cotton Formal Shirt - White", size: "42", quantity: 1, price: 3800, cogs: 1400 },
      { id: "it-7", productName: "Supima Cotton Polo - Midnight", size: "L", quantity: 1, price: 2400, cogs: 800 }
    ],
    delivery: {
      consignmentId: "ST-DH-89410",
      trackingCode: "ST-89410",
      status: "IN_TRANSIT"
    }
  }
]

export default async function DispatchAdminPage() {
  let orders: any[] = []

  try {
    const rawOrders = await prisma.order.findMany({
      take: 50,
      orderBy: { createdAt: "desc" },
      include: {
        items: true,
        delivery: true,
      }
    })

    if (rawOrders && rawOrders.length > 0) {
      orders = rawOrders.map((o) => ({
        id: o.id,
        orderNumber: o.orderNumber,
        createdAt: o.createdAt.toISOString(),
        status: o.status,
        shippingName: o.shippingName,
        shippingPhone: o.shippingPhone,
        shippingAddress: o.shippingAddress,
        shippingArea: o.shippingArea,
        shippingDistrict: o.shippingDistrict,
        shippingDivision: o.shippingDivision,
        paymentMethod: o.paymentMethod,
        paymentStatus: o.paymentStatus,
        total: Number(o.total),
        cogs: Number(o.total) * 0.35,
        items: o.items.map((it) => ({
          id: it.id,
          productName: it.productName,
          size: it.size,
          quantity: it.quantity,
          price: Number(it.price),
          cogs: Number(it.price) * 0.35,
        })),
        delivery: o.delivery ? {
          consignmentId: o.delivery.consignmentId || undefined,
          trackingCode: o.delivery.trackingCode || undefined,
          status: o.delivery.status,
        } : null
      }))
    } else {
      orders = FALLBACK_DISPATCH_ORDERS
    }
  } catch (err) {
    console.warn("DB connection error in DispatchAdminPage, using fallback:", err)
    orders = FALLBACK_DISPATCH_ORDERS
  }

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-8 animate-in fade-in duration-300">
      <DispatchClient initialOrders={orders} />
    </div>
  )
}

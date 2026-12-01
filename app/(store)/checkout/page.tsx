import CheckoutForm from "@/components/store/CheckoutForm"
import { getExchangeWindowDays } from "@/lib/exchangeWindow"
import { ShieldCheck } from "lucide-react"
import prisma from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { isBkashConfigured } from "@/lib/bkash"
import TrackCheckoutStart from "@/components/store/TrackCheckoutStart"

export default async function CheckoutPage() {
  const exchangeWindowDays = await getExchangeWindowDays()
  const session = await auth()
  const userId = session?.user?.id
  const userEmail = session?.user?.email ?? ""

  const [settings, checkoutFields, loyaltyData, creditData, shippingZones] = await Promise.all([
    prisma.setting.findMany({
      where: { key: { in: ["free_shipping_above", "shipping_charge", "enabled_payment_methods", "tax_enabled", "tax_rate", "tax_label", "gift_wrap_enabled", "gift_wrap_charge", "loyalty_points_per_taka", "points_redemption_rate", "bkash_merchant_number", "nagad_merchant_number"] } },
    }).catch(() => []),
    prisma.checkoutField.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" } }).catch(() => []),
    userId ? prisma.loyaltyPoint.aggregate({ where: { userId }, _sum: { points: true } }).catch(() => null) : null,
    userId ? prisma.storeCredit.findUnique({ where: { userId } }).catch(() => null) : null,
    prisma.shippingZone.findMany({ where: { isActive: true }, select: { districts: true, charge: true, freeShippingAbove: true } }).catch(() => []),
  ])

  const map = Object.fromEntries(settings.map((s) => [s.key, s.value]))
  const freeShippingThreshold = map.free_shipping_above ? Number(map.free_shipping_above) : null
  const shippingChargeAmount = Number(map.shipping_charge || 60)
  const bkashMerchantNumber = (map.bkash_merchant_number || "").trim()
  const nagadMerchantNumber = (map.nagad_merchant_number || "").trim()
  const hasBkashGateway = await isBkashConfigured().catch(() => false)
  const nagadId = process.env.NAGAD_MERCHANT_ID
  const hasNagadGateway = !!(nagadId && !nagadId.includes("your_nagad"))
  const configuredMethods = map.enabled_payment_methods
    ? map.enabled_payment_methods.split(",").map((s) => s.trim())
    : ["COD", "BKASH", "NAGAD"]
  // A wallet method needs either a live gateway or a manual merchant number; otherwise hide it.
  const enabledMethods = configuredMethods.filter((m) => {
    if (m === "BKASH") return hasBkashGateway || !!bkashMerchantNumber
    if (m === "NAGAD") return hasNagadGateway || !!nagadMerchantNumber
    return true
  })
  const taxEnabled = map.tax_enabled === "true"
  const taxRate = Number(map.tax_rate || 0)
  const taxLabel = map.tax_label || "VAT"
  const giftWrapEnabled = map.gift_wrap_enabled === "true"
  const giftWrapCharge = Number(map.gift_wrap_charge || 50)

  const loyaltyBalance = loyaltyData?._sum?.points ?? 0
  // 100 points = ৳1 by default (configurable)
  const loyaltyRedemptionRate = Number(map.points_redemption_rate || 100)
  const loyaltyMaxDiscount = Math.floor(loyaltyBalance / loyaltyRedemptionRate)

  const storeCreditBalance = Number(creditData?.balance ?? 0)

  const serialisedFields = JSON.parse(JSON.stringify(checkoutFields))

  return (
    <div className="bg-bindu-light-grey min-h-screen pt-8 pb-24 animate-in fade-in duration-500">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">

        <div className="flex flex-col items-center justify-center mb-10 text-center">
          <h1 className="text-3xl md:text-4xl font-heading font-bold text-bindu-navy mb-2 uppercase tracking-tight">Checkout</h1>
          <p className="text-xs text-bindu-text-muted flex items-center gap-1 uppercase tracking-widest font-bold">
            <ShieldCheck className="w-4 h-4 text-bindu-orange" /> Secure 256-bit SSL Encryption
          </p>
        </div>

        <TrackCheckoutStart />
        <CheckoutForm
          exchangeWindowDays={exchangeWindowDays}
          bkashMerchantNumber={bkashMerchantNumber}
          nagadMerchantNumber={nagadMerchantNumber}
          hasBkashGateway={hasBkashGateway}
          hasNagadGateway={hasNagadGateway}
          freeShippingThreshold={freeShippingThreshold}
          shippingChargeAmount={shippingChargeAmount}
          shippingZones={shippingZones.map(z => ({ districts: z.districts, charge: Number(z.charge), freeShippingAbove: z.freeShippingAbove ? Number(z.freeShippingAbove) : null }))}
          enabledPaymentMethods={enabledMethods}
          taxEnabled={taxEnabled}
          taxRate={taxRate}
          taxLabel={taxLabel}
          giftWrapEnabled={giftWrapEnabled}
          giftWrapCharge={giftWrapCharge}
          checkoutFields={serialisedFields}
          loyaltyBalance={loyaltyBalance}
          loyaltyMaxDiscount={loyaltyMaxDiscount}
          storeCreditBalance={storeCreditBalance}
          userId={userId}
          userEmail={userEmail}
        />
      </div>
    </div>
  )
}

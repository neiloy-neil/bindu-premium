import { WholesaleManagerClient } from "./WholesaleManagerClient"
import { initialWholesaleQuotes } from "@/lib/wholesale/data"

export const metadata = {
  title: "Wholesale & Stockist Proformas | Bindu Premium Admin",
  description: "B2B Wholesale management, custom negotiated proforma invoices, and bulk purchasing.",
}

export default function WholesaleAdminPage() {
  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-8 animate-in fade-in duration-300">
      <WholesaleManagerClient initialQuotes={initialWholesaleQuotes} />
    </div>
  )
}

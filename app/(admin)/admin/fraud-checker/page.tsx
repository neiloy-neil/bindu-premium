import PageHeader from "@/components/admin/PageHeader"
import FraudCheckerClient from "./FraudCheckerClient"

export const dynamic = "force-dynamic"

export default function FraudCheckerPage() {
  return (
    <div className="space-y-4">
      <PageHeader
        title="Fraud Checker"
        description="Type any customer number to see delivery history across Steadfast, Pathao, RedX, CarryBee and Paperfly, plus your own store orders."
      />
      <FraudCheckerClient />
    </div>
  )
}

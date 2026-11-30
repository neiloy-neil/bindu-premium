import { CampaignsVaultClient } from "@/components/store/CampaignsVaultClient"

export const metadata = {
  title: "Flash Drops & VIP Vault | Bindu Premium",
  description: "Live flash sales, time-locked VIP early access vaults, and upcoming capsule drop teasers from Bindu Premium.",
}

export default function CampaignsPage() {
  return (
    <div className="bg-[#FAF9F6] min-h-screen pt-8 pb-32">
      <div className="container mx-auto px-4 md:px-8 max-w-7xl">
        <CampaignsVaultClient />
      </div>
    </div>
  )
}

import PageHeader from "@/components/admin/PageHeader"
import EmailStudioClient from "./EmailStudioClient"

export const dynamic = "force-dynamic"

export default function EmailStudioPage() {
  const providers = [
    process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS ? "SMTP" : null,
    process.env.BREVO_API_KEY ? "Brevo" : null,
    process.env.RESEND_API_KEY ? "Resend" : null,
  ].filter((p): p is string => !!p)

  return (
    <div className="space-y-4">
      <PageHeader
        title="Email Studio"
        description="Preview every customer and admin email as it is sent, check mobile and desktop layouts, and send yourself a test."
      />
      <EmailStudioClient providers={providers} />
    </div>
  )
}

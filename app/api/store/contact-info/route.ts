import { NextResponse } from "next/server"
import { getContactInfo } from "@/lib/contactInfo"

export const dynamic = "force-dynamic"

// Public contact details for client components (WhatsApp chat link, support phone).
export async function GET() {
  return NextResponse.json(await getContactInfo())
}

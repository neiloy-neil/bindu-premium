import { NextRequest, NextResponse } from "next/server"

const VALID_VIP_PASSKEYS = [
  "VIP-EID-2026",
  "BINDU-VIP",
  "ARC-GOLD",
  "FLAGSHIP-2026"
]

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { passkey } = body

    if (!passkey || !passkey.trim()) {
      return NextResponse.json({ error: "Please enter your VIP passkey." }, { status: 400 })
    }

    const cleanPasskey = passkey.trim().toUpperCase()

    if (VALID_VIP_PASSKEYS.includes(cleanPasskey)) {
      return NextResponse.json({
        success: true,
        message: "VIP Passkey verified. Early access vault unlocked!",
        tier: "VIP Arc Gold Member"
      })
    }

    return NextResponse.json(
      { error: "Invalid VIP passkey. Please check your invitation email or SMS." },
      { status: 401 }
    )
  } catch (error) {
    return NextResponse.json({ error: "Failed to verify VIP passkey" }, { status: 500 })
  }
}

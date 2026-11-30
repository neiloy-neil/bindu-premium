import { APP_URL } from "@/lib/appUrl"
﻿import { NextRequest, NextResponse } from "next/server"

export async function POST(req: NextRequest) {
  const siteUrl = APP_URL
  return NextResponse.redirect(`${siteUrl}/checkout?ssl=cancel`, 303)
}

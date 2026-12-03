import { redirect } from "next/navigation"

// The old campaigns page showed placeholder products and stock counters. Real limited releases live under Drops.
export default function Page() {
  redirect("/drops")
}

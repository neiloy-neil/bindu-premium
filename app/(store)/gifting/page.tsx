import { redirect } from "next/navigation"

// The old Gifting page sold placeholder packaging/sets and generated gift-card codes that were never stored.
// Real gift cards (paid for at checkout) live at /gift-cards.
export default function GiftingPage() {
  redirect("/gift-cards")
}

import { redirect } from "next/navigation"

// The old journal listed placeholder articles. Real posts live under Blog (Admin → Blog).
export default function Page() {
  redirect("/blog")
}

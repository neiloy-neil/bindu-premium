import { redirect } from "next/navigation"

// The old campaign page returned the same placeholder campaign for every URL.
export default function Page() {
  redirect("/drops")
}

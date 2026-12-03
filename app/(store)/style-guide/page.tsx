import { redirect } from "next/navigation"

// The old style guide listed placeholder products. The real lookbook is managed in Admin.
export default function Page() {
  redirect("/lookbook")
}

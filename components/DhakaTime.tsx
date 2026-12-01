"use client"

import { installDhakaTimeDefaults } from "@/lib/dhaka"

// Installed at module load (before any child renders) so dates formatted in the browser also use Dhaka
// time, matching the server render and never causing a hydration mismatch.
installDhakaTimeDefaults()

export default function DhakaTime() {
  return null
}

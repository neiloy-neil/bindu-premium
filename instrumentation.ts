// Runs once when the server starts. Everything on the server uses Bangladesh time (Asia/Dhaka).
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    process.env.TZ = "Asia/Dhaka"
    const { installDhakaTimeDefaults } = await import("@/lib/dhaka")
    installDhakaTimeDefaults()
  }
}

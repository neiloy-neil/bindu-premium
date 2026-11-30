import { NotificationConsoleClient } from "./NotificationConsoleClient"
import { notificationHistory } from "@/lib/notifications/engine"

export default function NotificationsAdminPage() {
  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-8 animate-in fade-in duration-300">
      <NotificationConsoleClient initialLogs={notificationHistory} />
    </div>
  )
}

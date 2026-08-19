"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Bell, CheckCircle, AlertCircle, FileText, DollarSign } from "lucide-react"
import { getNotifications, updateNotification } from "@/lib/supabase/queries"
import { useToast } from "@/components/ui/toast-provider"
import type { Notification } from "@/types"

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [loading, setLoading] = useState(true)
  const { addToast } = useToast()

  useEffect(() => {
    fetchNotifications()
  }, [])

  const fetchNotifications = async () => {
    try {
      setLoading(true)
      const data = await getNotifications()
      setNotifications(data)
    } catch (error) {
      addToast({
        type: "error",
        title: "Failed to load notifications",
        description: "Please try again later.",
      })
    } finally {
      setLoading(false)
    }
  }

  const unreadCount = notifications.filter((n) => !n.isRead).length

  const handleMarkAsRead = async (id: string) => {
    try {
      await updateNotification(id, { isRead: true })
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
      )
      addToast({
        type: "success",
        title: "Notification marked as read",
      })
    } catch (error) {
      addToast({
        type: "error",
        title: "Failed to update notification",
        description: "Please try again.",
      })
    }
  }

  const handleMarkAllAsRead = async () => {
    try {
      const unreadNotifications = notifications.filter((n) => !n.isRead)
      await Promise.all(
        unreadNotifications.map((n) =>
          updateNotification(n.id, { isRead: true })
        )
      )
      setNotifications((prev) =>
        prev.map((n) => ({ ...n, isRead: true }))
      )
      addToast({
        type: "success",
        title: "All notifications marked as read",
      })
    } catch (error) {
      addToast({
        type: "error",
        title: "Failed to update notifications",
        description: "Please try again.",
      })
    }
  }

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case "invoice_overdue":
        return <AlertCircle className="h-5 w-5 text-red-600" />
      case "payment_received":
        return <DollarSign className="h-5 w-5 text-green-600" />
      case "new_lead":
        return <FileText className="h-5 w-5 text-blue-600" />
      case "task_due":
        return <Bell className="h-5 w-5 text-orange-600" />
      default:
        return <Bell className="h-5 w-5" />
    }
  }

  return (
    <div className="p-6 lg:p-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Notifications</h1>
          <p className="text-muted-foreground mt-1">
            Stay updated with important alerts
          </p>
        </div>
        {!loading && unreadCount > 0 && (
          <Button variant="outline" onClick={handleMarkAllAsRead}>Mark all as read</Button>
        )}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bell className="h-5 w-5" />
            All Notifications
            {!loading && unreadCount > 0 && (
              <Badge variant="destructive">{unreadCount} unread</Badge>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {loading ? (
            <>
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="flex gap-4 p-4 rounded-lg border">
                  <Skeleton className="h-5 w-5 flex-shrink-0" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-5 w-48" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-3 w-32" />
                  </div>
                </div>
              ))}
            </>
          ) : notifications.length === 0 ? (
            <div className="text-center py-12">
              <Bell className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
              <h3 className="text-lg font-semibold text-muted-foreground">
                No notifications
              </h3>
              <p className="text-sm text-muted-foreground mt-1">
                You&apos;re all caught up! Check back later for updates.
              </p>
            </div>
          ) : (
            notifications.map((notification) => (
              <div
                key={notification.id}
                className={`flex gap-4 p-4 rounded-lg border transition-colors cursor-pointer ${
                  !notification.isRead ? "bg-primary/5 border-primary/20" : "hover:bg-muted"
                }`}
                onClick={() => {
                  if (!notification.isRead) {
                    handleMarkAsRead(notification.id)
                  }
                }}
              >
                <div className="flex-shrink-0">{getNotificationIcon(notification.type)}</div>
                <div className="flex-1">
                  <div className="flex items-start justify-between">
                    <div className="font-semibold">{notification.title}</div>
                    {!notification.isRead && (
                      <div className="w-2 h-2 bg-primary rounded-full"></div>
                    )}
                  </div>
                  {notification.message && (
                    <div className="text-sm text-muted-foreground mt-1">
                      {notification.message}
                    </div>
                  )}
                  <div className="text-xs text-muted-foreground mt-2">
                    {new Date(notification.createdAt).toLocaleString()}
                  </div>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  )
}

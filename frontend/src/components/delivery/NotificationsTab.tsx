import React, { useState, useEffect } from "react";
import { useSelector } from "react-redux";
import { RootState } from "../../store";
import { motion } from "framer-motion";
import {
  Bell,
  Package,
  AlertCircle,
  CheckCircle,
  Clock,
  Filter,
  CheckCheck,
} from "lucide-react";

import { formatNotificationCopy } from "../../utils/notificationFormatter";

interface Notification {
  id: string;
  type: "order_assigned" | "order_completed" | "payment_received" | "system";
  title: string;
  message: string;
  eventType?: string;
  meta?: Record<string, any>;
  isRead: boolean;
  createdAt: string;
  orderId?: string;
  deepLink?: string;
}

const NotificationsTab: React.FC = () => {
  const { tokens } = useSelector((state: RootState) => state.auth);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);
  const [filter, setFilter] = useState<"all" | "orders" | "payments" | "system">("all");

  useEffect(() => {
    fetchNotifications();
  }, []);

  const fetchNotifications = async () => {
    try {
      setIsLoading(true);

      if (!tokens?.accessToken) {
        throw new Error("No authentication token available");
      }

      const response = await fetch("/api/notifications/v2?limit=50", {
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${tokens.accessToken}`,
        },
      });

      if (!response.ok) {
        throw new Error(`Unable to load notifications (${response.status})`);
      }

      const data = await response.json();
      const rows = Array.isArray(data?.notifications) ? data.notifications : [];
      setNotifications(rows.map((row: any) => {
        const eventType = String(row?.eventType || "").toLowerCase();
        const category = String(row?.category || "").toLowerCase();
        const type: Notification["type"] = category === "payment" || eventType.includes("payment")
          ? "payment_received"
          : eventType.includes("completed") || eventType.includes("delivered")
            ? "order_completed"
            : category === "order" || category === "delivery" || eventType.includes("order") || eventType.includes("delivery")
              ? "order_assigned"
              : "system";
        const deepLink = typeof row?.deepLink === "string" ? row.deepLink : undefined;
        const orderId = deepLink?.match(/\/orders\/([^/?#]+)/)?.[1];
        return {
          id: String(row?.id || ""),
          type,
          title: String(row?.title || "Notification"),
          message: String(row?.body || ""),
          eventType: typeof row?.eventType === "string" ? row.eventType : undefined,
          meta: row?.meta && typeof row.meta === "object" ? row.meta : undefined,
          isRead: Boolean(row?.isRead),
          createdAt: String(row?.createdAt || ""),
          deepLink,
          orderId,
        };
      }).filter((row: Notification) => Boolean(row.id)));
      setLoadError(null);
    } catch {
      setLoadError("Notifications are unavailable right now.");
    } finally {
      setIsLoading(false);
    }
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case "order_assigned":
        return <Package className="h-5 w-5 text-blue-600" />;
      case "order_completed":
        return <CheckCircle className="h-5 w-5 text-green-600" />;
      case "payment_received":
        return <Bell className="h-5 w-5 text-yellow-600" />;
      case "system":
        return <AlertCircle className="h-5 w-5 text-purple-600" />;
      default:
        return <Bell className="h-5 w-5 text-gray-600" />;
    }
  };

  const markAsRead = async (notificationId: string) => {
    if (!tokens?.accessToken) return false;
    try {
      const response = await fetch(`/api/notifications/${encodeURIComponent(notificationId)}/read`, {
        method: "PUT",
        headers: { Authorization: `Bearer ${tokens.accessToken}` },
      });
      if (!response.ok) return false;
      setNotifications((prev) => prev.map((notification) =>
        notification.id === notificationId ? { ...notification, isRead: true } : notification
      ));
      return true;
    } catch {
      return false;
    }
  };

  const markAllAsRead = async () => {
    if (!tokens?.accessToken || isUpdating) return;
    setIsUpdating(true);
    try {
      const response = await fetch("/api/notifications/read-all", {
        method: "PUT",
        headers: { Authorization: `Bearer ${tokens.accessToken}` },
      });
      if (!response.ok) throw new Error("Unable to update notifications");
      setNotifications((prev) => prev.map((notification) => ({ ...notification, isRead: true })));
    } catch {
      setLoadError("Unable to update notifications. Please try again.");
    } finally {
      setIsUpdating(false);
    }
  };

  const handleNotificationClick = async (notification: Notification) => {
    if (!notification.isRead && !(await markAsRead(notification.id))) {
      setLoadError("Unable to mark this notification as read. Please try again.");
      return;
    }
    
    // Navigate based on notification type
    // Note: Since we're in a tab system, we'll use window events to communicate with parent
    if (notification.orderId || notification.type === "order_assigned" || notification.type === "order_completed") {
      // Trigger navigation to home tab via custom event
      window.dispatchEvent(new CustomEvent("delivery-tab-change", { detail: { tab: "home", orderId: notification.orderId } }));
    } else if (notification.type === "payment_received") {
      // Trigger navigation to earnings tab
      window.dispatchEvent(new CustomEvent("delivery-tab-change", { detail: { tab: "earnings" } }));
    }
  };

  const filteredNotifications = notifications.filter((notification) => {
    if (filter === "all") return true;
    if (filter === "orders") return notification.type === "order_assigned" || notification.type === "order_completed";
    if (filter === "payments") return notification.type === "payment_received";
    if (filter === "system") return notification.type === "system";
    return true;
  });

  if (isLoading) {
    return (
      <div className="p-4 pb-20">
        <div className="text-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading notifications...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 pb-20">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-lg shadow-sm border border-gray-200"
      >
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-xl font-semibold text-gray-900 flex items-center">
              <Bell className="h-6 w-6 mr-2 text-blue-600" />
              Notifications
            </h2>
            {notifications.some(n => !n.isRead) && (
              <button
                onClick={() => void markAllAsRead()}
                disabled={isUpdating}
                className="flex items-center gap-1 text-sm text-blue-600 hover:text-blue-700 font-medium"
              >
                <CheckCheck className="h-4 w-4" />
                Mark all read
              </button>
            )}
          </div>
          <p className="text-sm text-gray-600 mb-4">
            Stay updated with your delivery assignments and earnings
          </p>
          
          {/* Filter Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto">
            <Filter className="h-4 w-4 text-gray-500 flex-shrink-0" />
            {(["all", "orders", "payments", "system"] as const).map((filterType) => (
              <button
                key={filterType}
                onClick={() => setFilter(filterType)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                  filter === filterType
                    ? "bg-blue-600 text-white"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                }`}
              >
                {filterType.charAt(0).toUpperCase() + filterType.slice(1)}
              </button>
            ))}
          </div>
        </div>

        <div className="divide-y divide-gray-200">
          {loadError ? (
            <div className="text-center py-8 px-4" role="alert">
              <p className="text-red-700 mb-3">{loadError}</p>
              <button onClick={() => void fetchNotifications()} className="text-blue-600 hover:underline font-medium">Retry</button>
            </div>
          ) : filteredNotifications.length === 0 ? (
            <div className="text-center py-8">
              <Bell className="h-12 w-12 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-600">
                {filter === "all" ? "No notifications yet" : `No ${filter} notifications`}
              </p>
            </div>
          ) : (
            filteredNotifications.map((notification) => {
              const formatted = formatNotificationCopy({
                eventType: (notification as any)?.eventType,
                meta: (notification as any)?.meta,
                fallbackTitle: (notification as any)?.title,
                fallbackBody: (notification as any)?.message,
              });

              return (
                <div
                  key={notification.id}
                  className={`p-4 hover:bg-gray-50 cursor-pointer transition-colors ${
                    !notification.isRead ? "bg-blue-50" : ""
                  }`}
                  onClick={() => handleNotificationClick(notification)}
                >
                  <div className="flex items-start space-x-3">
                    <div className="flex-shrink-0 mt-1">
                      {getNotificationIcon(notification.type)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <p
                          className={`font-medium ${
                            !notification.isRead
                              ? "text-gray-900"
                              : "text-gray-700"
                          }`}
                        >
                          {formatted.title}
                        </p>
                        <div className="flex items-center text-xs text-gray-500">
                          <Clock className="h-3 w-3 mr-1" />
                          {new Date(notification.createdAt).toLocaleTimeString()}
                        </div>
                      </div>
                      <p className="text-sm text-gray-600 mt-1">
                        {formatted.body}
                      </p>
                      {!notification.isRead && (
                        <div className="mt-2">
                          <span className="inline-block w-2 h-2 bg-blue-600 rounded-full"></span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </motion.div>
    </div>
  );
};

export default NotificationsTab;

import type { Notification } from "@/lib/api";

/**
 * NotificationBell component props
 */
export interface NotificationBellProps {
	/** Initial unread count for SSR hydration */
	readonly initialUnreadCount?: number;
	/** Initial notifications for SSR hydration */
	readonly initialNotifications?: readonly Notification[];
}

/**
 * NotificationItem component props
 */
export interface NotificationItemProps {
	/** The notification to display */
	readonly notification: Notification;
	/** Callback when notification is clicked */
	readonly onMarkRead?: (id: string) => void;
}

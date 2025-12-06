"use client";

import { Bell, Calendar, CheckCircle2, Flame, Info, Star, TrendingUp, Trophy } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import {
	useIsMobile,
	useMarkAllNotificationsRead,
	useMarkNotificationRead,
	useNotifications,
	useUnreadCount,
} from "@/hooks";
import type { NotificationType } from "@/lib/api";
import { QueryProvider } from "@/lib/query";
import { cn } from "@/lib/utils";
import type { NotificationBellProps, NotificationItemProps } from "./notification-bell.types";

/**
 * Icon mapping for notification types
 */
const notificationIcons: Record<NotificationType, typeof Bell> = {
	achievement_earned: Trophy,
	streak_at_risk: Flame,
	streak_broken: Flame,
	level_up: TrendingUp,
	milestone_reached: Star,
	daily_reminder: Calendar,
	weekly_summary: Info,
	system: Info,
};

/**
 * Color mapping for notification types
 */
const notificationColors: Record<NotificationType, string> = {
	achievement_earned: "text-yellow-500",
	streak_at_risk: "text-yellow-500",
	streak_broken: "text-red-500",
	level_up: "text-green-500",
	milestone_reached: "text-purple-500",
	daily_reminder: "text-blue-500",
	weekly_summary: "text-blue-500",
	system: "text-muted-foreground",
};

/**
 * Format relative time for notifications
 */
function formatRelativeTime(dateString: string): string {
	const date = new Date(dateString);
	const now = new Date();
	const diffMs = now.getTime() - date.getTime();
	const diffMins = Math.floor(diffMs / 60000);
	const diffHours = Math.floor(diffMins / 60);
	const diffDays = Math.floor(diffHours / 24);

	if (diffMins < 1) return "Just now";
	if (diffMins < 60) return `${diffMins}m ago`;
	if (diffHours < 24) return `${diffHours}h ago`;
	if (diffDays < 7) return `${diffDays}d ago`;
	return date.toLocaleDateString();
}

/**
 * Individual notification item
 */
function NotificationItem({ notification, onMarkRead }: NotificationItemProps) {
	const Icon = notificationIcons[notification.type];
	const iconColor = notificationColors[notification.type];
	const isUnread = !notification.readAt;

	return (
		<button
			type="button"
			className={cn(
				"flex w-full items-start gap-3 rounded-md p-3 text-left transition-colors hover:bg-muted/50",
				isUnread && "bg-muted/30"
			)}
			onClick={() => isUnread && onMarkRead?.(notification.id)}
		>
			<div className={cn("mt-0.5 rounded-full bg-muted p-2", isUnread && "bg-primary/10")}>
				<Icon className={cn("h-4 w-4", iconColor)} />
			</div>
			<div className="flex-1 space-y-1">
				<div className="flex items-start justify-between gap-2">
					<p className={cn("text-sm font-medium", !isUnread && "text-muted-foreground")}>
						{notification.title}
					</p>
					{isUnread && <div className="mt-1.5 h-2 w-2 rounded-full bg-primary" />}
				</div>
				<p className="text-xs text-muted-foreground line-clamp-2">{notification.message}</p>
				<p className="text-xs text-muted-foreground/70">
					{formatRelativeTime(notification.createdAt)}
				</p>
			</div>
		</button>
	);
}

/**
 * Inner notification bell component that uses hooks
 */
function NotificationBellInner({
	initialUnreadCount,
	initialNotifications,
}: NotificationBellProps) {
	const isMobile = useIsMobile();
	const [isOpen, setIsOpen] = useState(false);

	const { data: unreadData, isLoading: isLoadingCount } = useUnreadCount({
		initialData:
			initialUnreadCount !== undefined ? { success: true, count: initialUnreadCount } : undefined,
	});

	const { data: notificationsData, isLoading: isLoadingNotifications } = useNotifications({
		limit: 10,
		enabled: isOpen, // Only fetch when popover is open
		initialData: initialNotifications
			? {
					success: true,
					notifications: initialNotifications,
					pagination: { page: 1, limit: 10, total: initialNotifications.length, hasMore: false },
				}
			: undefined,
	});

	const markRead = useMarkNotificationRead();
	const markAllRead = useMarkAllNotificationsRead();

	const unreadCount = unreadData?.count ?? 0;
	const notifications = notificationsData?.notifications ?? [];

	const handleMarkRead = (id: string) => {
		markRead.mutate(id);
	};

	const handleMarkAllRead = () => {
		markAllRead.mutate();
	};

	return (
		<Popover open={isOpen} onOpenChange={setIsOpen}>
			<PopoverTrigger asChild>
				<Button variant="ghost" size="icon" className={cn("relative", isMobile && "h-11 w-11")}>
					<Bell className={isMobile ? "h-6 w-6" : "h-5 w-5"} />
					{isLoadingCount ? (
						<Skeleton
							className={cn(
								"absolute rounded-full",
								isMobile ? "-right-0.5 -top-0.5 h-5 w-5" : "-right-1 -top-1 h-4 w-4"
							)}
						/>
					) : unreadCount > 0 ? (
						<span
							className={cn(
								"absolute flex items-center justify-center rounded-full bg-destructive font-medium text-destructive-foreground",
								isMobile
									? "-right-0.5 -top-0.5 h-5 min-w-5 px-1 text-xs"
									: "-right-1 -top-1 h-4 min-w-4 px-1 text-[10px]"
							)}
						>
							{unreadCount > 99 ? "99+" : unreadCount}
						</span>
					) : null}
					<span className="sr-only">
						{unreadCount > 0 ? `${unreadCount} unread notifications` : "Notifications"}
					</span>
				</Button>
			</PopoverTrigger>
			<PopoverContent
				className="w-80 p-0"
				align={isMobile ? "center" : "end"}
				collisionPadding={20}
			>
				<div className="flex items-center justify-between border-b px-4 py-3">
					<h4 className="font-semibold">Notifications</h4>
					{unreadCount > 0 && (
						<Button
							variant="ghost"
							size="sm"
							className="h-auto px-2 py-1 text-xs"
							onClick={handleMarkAllRead}
							disabled={markAllRead.isPending}
						>
							<CheckCircle2 className="mr-1 h-3 w-3" />
							Mark all read
						</Button>
					)}
				</div>

				<ScrollArea className="h-[300px]">
					{isLoadingNotifications ? (
						<div className="space-y-2 p-4">
							{["skeleton-1", "skeleton-2", "skeleton-3"].map((key) => (
								<div key={key} className="flex gap-3">
									<Skeleton className="h-8 w-8 rounded-full" />
									<div className="flex-1 space-y-2">
										<Skeleton className="h-4 w-3/4" />
										<Skeleton className="h-3 w-full" />
									</div>
								</div>
							))}
						</div>
					) : notifications.length === 0 ? (
						<div className="flex flex-col items-center justify-center py-8 text-center">
							<Bell className="mb-2 h-8 w-8 text-muted-foreground/50" />
							<p className="text-sm text-muted-foreground">No notifications yet</p>
						</div>
					) : (
						<div className="divide-y">
							{notifications.map((notification) => (
								<NotificationItem
									key={notification.id}
									notification={notification}
									onMarkRead={handleMarkRead}
								/>
							))}
						</div>
					)}
				</ScrollArea>

				{notifications.length > 0 && (
					<div className="border-t p-2">
						<Button variant="ghost" size="sm" className="w-full" asChild>
							<a href="/notifications">View all notifications</a>
						</Button>
					</div>
				)}
			</PopoverContent>
		</Popover>
	);
}

/**
 * Notification bell with dropdown panel
 *
 * Shows unread count badge and lists recent notifications
 * with ability to mark as read
 *
 * Includes its own QueryProvider for use as a standalone React island.
 *
 * @example
 * ```tsx
 * <NotificationBell />
 * ```
 */
export function NotificationBell(props: NotificationBellProps) {
	return (
		<QueryProvider showLoadingBar={false}>
			<NotificationBellInner {...props} />
		</QueryProvider>
	);
}

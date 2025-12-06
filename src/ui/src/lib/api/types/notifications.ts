/**
 * Notification type
 */
export type NotificationType =
	| "achievement_earned"
	| "streak_at_risk"
	| "streak_broken"
	| "level_up"
	| "milestone_reached"
	| "daily_reminder"
	| "weekly_summary"
	| "system";

/**
 * Notification priority
 */
export type NotificationPriority = "low" | "medium" | "high";

/**
 * Notification data (varies by type)
 */
export type NotificationData = Readonly<{
	achievementId?: string;
	achievementName?: string;
	streakDays?: number;
	moduleId?: string;
	moduleName?: string;
	level?: number;
	[key: string]: unknown;
}>;

/**
 * A single notification
 */
export type Notification = Readonly<{
	id: string;
	type: NotificationType;
	title: string;
	message: string;
	data: NotificationData | null;
	priority: NotificationPriority;
	readAt: string | null;
	createdAt: string;
}>;

/**
 * Response from GET /api/notifications
 */
export type NotificationsResponse = Readonly<{
	success: true;
	notifications: readonly Notification[];
	pagination: {
		page: number;
		limit: number;
		total: number;
		hasMore: boolean;
	};
}>;

/**
 * Response from GET /api/notifications/unread/count
 */
export type UnreadCountResponse = Readonly<{
	success: true;
	count: number;
}>;

/**
 * Response from POST /api/notifications/:id/read
 */
export type MarkReadResponse = Readonly<{
	success: true;
	notification: Notification;
}>;

/**
 * Response from POST /api/notifications/read-all
 */
export type MarkAllReadResponse = Readonly<{
	success: true;
	count: number;
}>;

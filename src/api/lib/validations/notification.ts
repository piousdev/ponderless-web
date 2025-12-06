import { z } from "zod";

// ============================================================================
// 9.1 In-App Notification Schemas
// ============================================================================

/**
 * Notification type enum - all supported notification types
 */
export const NotificationTypeSchema = z.enum([
	// Achievement & Streak
	"achievement_unlocked",
	"streak_milestone",
	"streak_at_risk",
	"streak_lost",
	"daily_reminder",
	// Subscription & Billing
	"subscription_created",
	"subscription_renewed",
	"subscription_cancelled",
	"subscription_expiring",
	"payment_succeeded",
	"payment_failed",
	// System
	"welcome",
	"feature_announcement",
	"maintenance",
]);

export type NotificationType = z.infer<typeof NotificationTypeSchema>;

/**
 * GET /notifications - List notifications query parameters
 */
export const NotificationListQuerySchema = z.object({
	page: z.coerce.number().int().positive().optional().default(1),
	limit: z.coerce.number().int().positive().max(100).optional().default(20),
	type: NotificationTypeSchema.optional(),
	unreadOnly: z
		.string()
		.optional()
		.transform((val) => val === "true"),
});

export type NotificationListQueryInput = z.infer<typeof NotificationListQuerySchema>;

/**
 * Notification ID path parameter
 */
export const NotificationIdParamSchema = z.object({
	id: z.string().uuid("Invalid notification ID"),
});

export type NotificationIdParamInput = z.infer<typeof NotificationIdParamSchema>;

/**
 * Notification retention days - user configurable
 */
export const NotificationRetentionDaysSchema = z.enum(["7", "30", "90", "365"]).transform(Number);

export type NotificationRetentionDays = z.infer<typeof NotificationRetentionDaysSchema>;

/**
 * PATCH /users/me/notifications - Update notification retention setting
 */
export const UpdateNotificationRetentionSchema = z.object({
	retentionDays: z
		.number()
		.int()
		.refine((val) => [7, 30, 90, 365].includes(val), {
			message: "Retention days must be 7, 30, 90, or 365",
		}),
});

export type UpdateNotificationRetentionInput = z.infer<typeof UpdateNotificationRetentionSchema>;

// ============================================================================
// Notification Response Types
// ============================================================================

/**
 * Single notification response shape
 */
export interface NotificationResponse {
	readonly id: string;
	readonly type: string;
	readonly title: string;
	readonly body: string;
	readonly actionUrl: string | null;
	readonly actionLabel: string | null;
	readonly data: Record<string, unknown> | null;
	readonly readAt: Date | null;
	readonly dismissedAt: Date | null;
	readonly channels: {
		readonly inApp: boolean;
		readonly push: boolean;
		readonly email: boolean;
	};
	readonly createdAt: Date;
}

/**
 * Paginated notifications list response
 */
export interface NotificationListResponse {
	readonly notifications: readonly NotificationResponse[];
	readonly pagination: {
		readonly page: number;
		readonly limit: number;
		readonly total: number;
		readonly totalPages: number;
	};
}

/**
 * Unread count response
 */
export interface UnreadCountResponse {
	readonly count: number;
}

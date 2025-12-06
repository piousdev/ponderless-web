import { z } from "zod";

// ============================================================================
// 9.2 Push Subscription Schemas
// ============================================================================

/**
 * Web Push subscription keys
 */
export const PushKeysSchema = z.object({
	p256dh: z.string().min(1, "p256dh key is required"),
	auth: z.string().min(1, "auth key is required"),
});

export type PushKeys = z.infer<typeof PushKeysSchema>;

/**
 * Device type enum
 */
export const DeviceTypeSchema = z.enum(["desktop", "mobile", "tablet", "unknown"]);

export type DeviceType = z.infer<typeof DeviceTypeSchema>;

/**
 * POST /push/subscribe - Create push subscription
 */
export const CreatePushSubscriptionSchema = z.object({
	endpoint: z.string().url("Invalid push endpoint URL"),
	keys: PushKeysSchema,
	deviceName: z.string().max(100).optional(),
	deviceType: DeviceTypeSchema.optional().default("unknown"),
});

export type CreatePushSubscriptionInput = z.infer<typeof CreatePushSubscriptionSchema>;

/**
 * DELETE /push/subscribe - Unsubscribe by endpoint
 */
export const UnsubscribePushSchema = z.object({
	endpoint: z.string().url("Invalid push endpoint URL"),
});

export type UnsubscribePushInput = z.infer<typeof UnsubscribePushSchema>;

/**
 * Push subscription ID path parameter
 */
export const PushSubscriptionIdParamSchema = z.object({
	id: z.string().uuid("Invalid subscription ID"),
});

export type PushSubscriptionIdParamInput = z.infer<typeof PushSubscriptionIdParamSchema>;

// ============================================================================
// Push Subscription Response Types
// ============================================================================

/**
 * Single push subscription response shape
 */
export interface PushSubscriptionResponse {
	readonly id: string;
	readonly endpoint: string;
	readonly deviceType: string | null;
	readonly deviceName: string | null;
	readonly active: boolean;
	readonly lastUsedAt: Date | null;
	readonly createdAt: Date;
}

/**
 * Push subscriptions list response
 */
export interface PushSubscriptionListResponse {
	readonly subscriptions: readonly PushSubscriptionResponse[];
}

/**
 * Push subscription created response
 */
export interface PushSubscriptionCreatedResponse {
	readonly subscription: PushSubscriptionResponse;
	readonly vapidPublicKey: string;
}

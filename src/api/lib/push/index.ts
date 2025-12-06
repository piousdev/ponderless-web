/**
 * Push Notification Service
 *
 * Uses OneSignal for all push notification functionality.
 * OneSignal provides:
 * - Intelligent Delivery (AI send-time optimization)
 * - Multi-platform support (web, iOS, Android)
 * - Segmentation and targeting
 * - A/B testing
 * - Analytics
 *
 * Environment variables required:
 * - ONESIGNAL_APP_ID: Your OneSignal App ID
 * - ONESIGNAL_REST_API_KEY: REST API key for server operations
 */

import { logger } from "../logger";
import { type OneSignalConfig, OneSignalProvider } from "./onesignal";

export type { OneSignalConfig } from "./onesignal";

/**
 * Push notification payload
 */
export interface PushPayload {
	title: string;
	body: string;
	icon?: string;
	badge?: string;
	/** Tag for notification grouping/replacement */
	tag?: string;
	/** URL to open when notification is clicked */
	url?: string;
	/** Custom data payload */
	data?: Record<string, unknown>;
	/** Action buttons */
	actions?: Array<{
		action: string;
		title: string;
		icon?: string;
	}>;
}

/**
 * Provider interface for backwards compatibility
 */
export interface PushProvider {
	isConfigured(): boolean;
	getPublicKey(): string | null;
	send(
		subscription: { endpoint: string; keys: { p256dh: string; auth: string } },
		payload: PushPayload
	): Promise<{ success: boolean; error?: string; expired?: boolean }>;
}

// Singleton OneSignal provider instance
let onesignalProvider: OneSignalProvider | null = null;

/**
 * Initialize the push notification service with OneSignal
 * Call this at application startup
 *
 * @example
 * ```ts
 * import { initializePush } from './lib/push';
 *
 * initializePush({
 *   appId: process.env.ONESIGNAL_APP_ID,
 *   restApiKey: process.env.ONESIGNAL_REST_API_KEY,
 * });
 * ```
 */
export function initializePush(config: OneSignalConfig): void {
	onesignalProvider = new OneSignalProvider(config);
	logger.info("OneSignal provider initialized");
}

/**
 * Get the OneSignal provider instance
 * Returns null if not initialized
 */
export function getProvider(): OneSignalProvider | null {
	return onesignalProvider;
}

/**
 * Check if push notifications are configured
 */
export function isPushConfigured(): boolean {
	return onesignalProvider?.isConfigured() ?? false;
}

/**
 * Send notification to a specific user by their ID
 * This is the primary method for sending notifications
 */
export async function sendToUser(
	userId: string,
	payload: PushPayload
): Promise<{ success: boolean; error?: string; notificationId?: string }> {
	if (!onesignalProvider) {
		logger.warn("Push provider not initialized - call initializePush first");
		return { success: false, error: "Push provider not initialized" };
	}

	return onesignalProvider.sendToUser(userId, payload);
}

/**
 * Send notification to multiple users
 */
export async function sendToUsers(
	userIds: string[],
	payload: PushPayload
): Promise<{ success: boolean; error?: string; notificationId?: string }> {
	if (!onesignalProvider) {
		logger.warn("Push provider not initialized - call initializePush first");
		return { success: false, error: "Push provider not initialized" };
	}

	return onesignalProvider.sendToUsers(userIds, payload);
}

/**
 * Send notification to a segment
 *
 * @param segments - OneSignal segment names (e.g., ["Active Users", "Subscribed Users"])
 * @param payload - Notification content
 * @param options - Additional options like scheduling and intelligent delivery
 */
export async function sendToSegment(
	segments: string[],
	payload: PushPayload,
	options?: {
		excludeSegments?: string[];
		sendAfter?: string;
		useIntelligentDelivery?: boolean;
	}
): Promise<{ success: boolean; error?: string; notificationId?: string }> {
	if (!onesignalProvider) {
		logger.warn("Push provider not initialized - call initializePush first");
		return { success: false, error: "Push provider not initialized" };
	}

	return onesignalProvider.sendToSegment(segments, payload, options);
}

/**
 * Create or update a user in OneSignal
 * Call this when a user registers or updates their profile
 */
export async function syncUser(
	userId: string,
	properties?: {
		language?: string;
		timezone?: string;
		tags?: Record<string, string>;
	}
): Promise<{ success: boolean; error?: string }> {
	if (!onesignalProvider) {
		logger.warn("Push provider not initialized - call initializePush first");
		return { success: false, error: "Push provider not initialized" };
	}

	return onesignalProvider.upsertUser(userId, properties);
}

/**
 * Update user tags for segmentation
 *
 * @param userId - User ID
 * @param tags - Tags to set (set value to null to remove a tag)
 *
 * @example
 * ```ts
 * // Set tags for a user
 * await updateUserTags('user123', {
 *   streak_days: '15',
 *   subscription_tier: 'premium',
 *   last_practice_date: '2024-01-15',
 * });
 *
 * // Remove a tag
 * await updateUserTags('user123', {
 *   old_tag: null,
 * });
 * ```
 */
export async function updateUserTags(
	userId: string,
	tags: Record<string, string | null>
): Promise<{ success: boolean; error?: string }> {
	if (!onesignalProvider) {
		logger.warn("Push provider not initialized - call initializePush first");
		return { success: false, error: "Push provider not initialized" };
	}

	return onesignalProvider.updateUserTags(userId, tags);
}

// Re-export OneSignalProvider for advanced usage
export { OneSignalProvider } from "./onesignal";

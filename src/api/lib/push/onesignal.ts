import { logger } from "../logger";
import type { PushPayload, PushProvider } from "./index";

/**
 * OneSignal configuration
 */
export interface OneSignalConfig {
	/** OneSignal App ID */
	appId: string;
	/** REST API Key for server-side operations */
	restApiKey: string;
}

const ONESIGNAL_API_BASE = "https://api.onesignal.com";

interface OneSignalNotificationResponse {
	id?: string;
	recipients?: number;
	errors?: string[];
}

interface OneSignalUserResponse {
	identity?: {
		onesignal_id?: string;
		external_id?: string;
	};
}

/**
 * OneSignal Push Provider using REST API
 *
 * Implements the PushProvider interface using OneSignal's REST API directly.
 * No SDK dependencies - uses native fetch for all API calls.
 *
 * Features:
 * - Send notifications to specific users by external_id
 * - Send notifications to segments (Active Users, etc.)
 * - Support for Intelligent Delivery (AI send-time optimization)
 * - Multi-language content support
 * - Custom data payloads
 *
 * @example
 * ```ts
 * import { OneSignalProvider } from './onesignal';
 *
 * const provider = new OneSignalProvider({
 *   appId: env.ONESIGNAL_APP_ID,
 *   restApiKey: env.ONESIGNAL_REST_API_KEY,
 * });
 * ```
 */
export class OneSignalProvider implements PushProvider {
	private appId: string;
	private restApiKey: string;
	private configured: boolean;

	constructor(config: OneSignalConfig) {
		this.appId = config.appId;
		this.restApiKey = config.restApiKey;
		this.configured = Boolean(config.appId && config.restApiKey);

		if (this.configured) {
			logger.info({ appId: config.appId }, "OneSignal provider initialized");
		} else {
			logger.warn("OneSignal provider not configured - missing appId or restApiKey");
		}
	}

	/**
	 * Make an authenticated request to OneSignal API
	 */
	private async request<T>(
		endpoint: string,
		options: {
			method?: string;
			body?: Record<string, unknown>;
		} = {}
	): Promise<T> {
		const response = await fetch(`${ONESIGNAL_API_BASE}${endpoint}`, {
			method: options.method ?? "GET",
			headers: {
				Authorization: `Basic ${this.restApiKey}`,
				"Content-Type": "application/json",
				Accept: "application/json",
			},
			body: options.body ? JSON.stringify(options.body) : undefined,
		});

		if (!response.ok) {
			const errorText = await response.text();
			throw new Error(`OneSignal API error (${response.status}): ${errorText}`);
		}

		return response.json() as Promise<T>;
	}

	/**
	 * Check if OneSignal is properly configured
	 */
	isConfigured(): boolean {
		return this.configured;
	}

	/**
	 * OneSignal handles public keys on the client side via their SDK
	 * This returns null as the web SDK manages this automatically
	 */
	getPublicKey(): string | null {
		return null;
	}

	/**
	 * Send a push notification via OneSignal
	 *
	 * Note: OneSignal uses external_id to identify users, not individual
	 * subscription endpoints. The subscription parameter is kept for
	 * interface compatibility.
	 */
	async send(
		subscription: { endpoint: string; keys: { p256dh: string; auth: string } },
		payload: PushPayload
	): Promise<{ success: boolean; error?: string; expired?: boolean }> {
		if (!this.configured) {
			return {
				success: false,
				error: "OneSignal not configured",
			};
		}

		try {
			const notificationBody: Record<string, unknown> = {
				app_id: this.appId,
				contents: { en: payload.body },
				headings: { en: payload.title },
				included_segments: ["Subscribed Users"],
			};

			if (payload.url) {
				notificationBody.url = payload.url;
			}

			if (payload.icon) {
				notificationBody.chrome_web_icon = payload.icon;
				notificationBody.firefox_icon = payload.icon;
			}

			if (payload.badge) {
				notificationBody.chrome_web_badge = payload.badge;
			}

			if (payload.data) {
				notificationBody.data = payload.data;
			}

			if (payload.tag) {
				notificationBody.collapse_id = payload.tag;
			}

			if (payload.actions && payload.actions.length > 0) {
				notificationBody.web_buttons = payload.actions.map((action) => ({
					id: action.action,
					text: action.title,
					icon: action.icon,
					url: payload.url || "",
				}));
			}

			const response = await this.request<OneSignalNotificationResponse>("/notifications", {
				method: "POST",
				body: notificationBody,
			});

			logger.info(
				{ notificationId: response.id, recipients: response.recipients },
				"Notification sent via OneSignal"
			);

			return { success: true };
		} catch (error) {
			const errorMessage = error instanceof Error ? error.message : "Unknown OneSignal error";

			logger.error(
				{ err: errorMessage, endpoint: subscription.endpoint.slice(0, 50) },
				"Failed to send notification via OneSignal"
			);

			const isExpired =
				errorMessage.includes("invalid") ||
				errorMessage.includes("unsubscribed") ||
				errorMessage.includes("not found");

			return {
				success: false,
				error: errorMessage,
				expired: isExpired,
			};
		}
	}

	/**
	 * Send notification to a specific user by their external ID
	 * This is the preferred method for targeting specific users
	 */
	async sendToUser(
		externalId: string,
		payload: PushPayload
	): Promise<{ success: boolean; error?: string; notificationId?: string }> {
		if (!this.configured) {
			return {
				success: false,
				error: "OneSignal not configured",
			};
		}

		try {
			const notificationBody: Record<string, unknown> = {
				app_id: this.appId,
				contents: { en: payload.body },
				headings: { en: payload.title },
				include_aliases: {
					external_id: [externalId],
				},
				target_channel: "push",
			};

			if (payload.url) {
				notificationBody.url = payload.url;
			}

			if (payload.data) {
				notificationBody.data = payload.data;
			}

			if (payload.tag) {
				notificationBody.collapse_id = payload.tag;
			}

			const response = await this.request<OneSignalNotificationResponse>("/notifications", {
				method: "POST",
				body: notificationBody,
			});

			logger.info(
				{ externalId, notificationId: response.id, recipients: response.recipients },
				"Notification sent to user via OneSignal"
			);

			return {
				success: true,
				notificationId: response.id,
			};
		} catch (error) {
			const errorMessage = error instanceof Error ? error.message : "Unknown OneSignal error";

			logger.error(
				{ err: errorMessage, externalId },
				"Failed to send notification to user via OneSignal"
			);

			return {
				success: false,
				error: errorMessage,
			};
		}
	}

	/**
	 * Send notification to multiple users by their external IDs
	 */
	async sendToUsers(
		externalIds: string[],
		payload: PushPayload
	): Promise<{ success: boolean; error?: string; notificationId?: string }> {
		if (!this.configured) {
			return {
				success: false,
				error: "OneSignal not configured",
			};
		}

		if (externalIds.length === 0) {
			return {
				success: false,
				error: "No users specified",
			};
		}

		try {
			const notificationBody: Record<string, unknown> = {
				app_id: this.appId,
				contents: { en: payload.body },
				headings: { en: payload.title },
				include_aliases: {
					external_id: externalIds,
				},
				target_channel: "push",
			};

			if (payload.url) {
				notificationBody.url = payload.url;
			}

			if (payload.data) {
				notificationBody.data = payload.data;
			}

			if (payload.tag) {
				notificationBody.collapse_id = payload.tag;
			}

			const response = await this.request<OneSignalNotificationResponse>("/notifications", {
				method: "POST",
				body: notificationBody,
			});

			logger.info(
				{
					userCount: externalIds.length,
					notificationId: response.id,
					recipients: response.recipients,
				},
				"Notification sent to multiple users via OneSignal"
			);

			return {
				success: true,
				notificationId: response.id,
			};
		} catch (error) {
			const errorMessage = error instanceof Error ? error.message : "Unknown OneSignal error";

			logger.error(
				{ err: errorMessage, userCount: externalIds.length },
				"Failed to send notification to users via OneSignal"
			);

			return {
				success: false,
				error: errorMessage,
			};
		}
	}

	/**
	 * Send notification to a segment (e.g., "Active Users", "Subscribed Users")
	 */
	async sendToSegment(
		segments: string[],
		payload: PushPayload,
		options?: {
			/** Exclude these segments */
			excludeSegments?: string[];
			/** Schedule for later (ISO 8601 timestamp) */
			sendAfter?: string;
			/** Use Intelligent Delivery (AI send-time optimization) */
			useIntelligentDelivery?: boolean;
		}
	): Promise<{ success: boolean; error?: string; notificationId?: string }> {
		if (!this.configured) {
			return {
				success: false,
				error: "OneSignal not configured",
			};
		}

		try {
			const notificationBody: Record<string, unknown> = {
				app_id: this.appId,
				contents: { en: payload.body },
				headings: { en: payload.title },
				included_segments: segments,
			};

			if (payload.url) {
				notificationBody.url = payload.url;
			}

			if (payload.data) {
				notificationBody.data = payload.data;
			}

			if (payload.tag) {
				notificationBody.collapse_id = payload.tag;
			}

			if (options?.excludeSegments) {
				notificationBody.excluded_segments = options.excludeSegments;
			}

			if (options?.sendAfter) {
				notificationBody.send_after = options.sendAfter;
			}

			if (options?.useIntelligentDelivery) {
				notificationBody.delayed_option = "last-active";
			}

			const response = await this.request<OneSignalNotificationResponse>("/notifications", {
				method: "POST",
				body: notificationBody,
			});

			logger.info(
				{ segments, notificationId: response.id, recipients: response.recipients },
				"Notification sent to segment via OneSignal"
			);

			return {
				success: true,
				notificationId: response.id,
			};
		} catch (error) {
			const errorMessage = error instanceof Error ? error.message : "Unknown OneSignal error";

			logger.error(
				{ err: errorMessage, segments },
				"Failed to send notification to segment via OneSignal"
			);

			return {
				success: false,
				error: errorMessage,
			};
		}
	}

	/**
	 * Create or update a user in OneSignal
	 * Call this when a user signs up or logs in
	 */
	async upsertUser(
		externalId: string,
		properties?: {
			language?: string;
			timezone?: string;
			tags?: Record<string, string>;
		}
	): Promise<{ success: boolean; error?: string; onesignalId?: string }> {
		if (!this.configured) {
			return {
				success: false,
				error: "OneSignal not configured",
			};
		}

		try {
			const userBody: Record<string, unknown> = {
				identity: {
					external_id: externalId,
				},
			};

			if (properties) {
				userBody.properties = {
					language: properties.language,
					timezone_id: properties.timezone,
					tags: properties.tags,
				};
			}

			const response = await this.request<OneSignalUserResponse>(`/apps/${this.appId}/users`, {
				method: "POST",
				body: userBody,
			});

			logger.info(
				{ externalId, onesignalId: response.identity?.onesignal_id },
				"User created/updated in OneSignal"
			);

			return {
				success: true,
				onesignalId: response.identity?.onesignal_id,
			};
		} catch (error) {
			const errorMessage = error instanceof Error ? error.message : "Unknown OneSignal error";

			// 409 means user already exists, which is fine
			if (errorMessage.includes("409") || errorMessage.includes("already exists")) {
				return { success: true };
			}

			logger.error({ err: errorMessage, externalId }, "Failed to create/update user in OneSignal");

			return {
				success: false,
				error: errorMessage,
			};
		}
	}

	/**
	 * Update user tags (used for segmentation)
	 */
	async updateUserTags(
		externalId: string,
		tags: Record<string, string | null>
	): Promise<{ success: boolean; error?: string }> {
		if (!this.configured) {
			return {
				success: false,
				error: "OneSignal not configured",
			};
		}

		try {
			// Filter out null values for tag deletion
			const activeTags: Record<string, string> = {};
			for (const [key, value] of Object.entries(tags)) {
				if (value !== null) {
					activeTags[key] = value;
				}
			}

			const updateBody = {
				properties: {
					tags: activeTags,
				},
			};

			await this.request(`/apps/${this.appId}/users/by/external_id/${externalId}`, {
				method: "PATCH",
				body: updateBody,
			});

			logger.info(
				{ externalId, tagCount: Object.keys(activeTags).length },
				"User tags updated in OneSignal"
			);

			return { success: true };
		} catch (error) {
			const errorMessage = error instanceof Error ? error.message : "Unknown OneSignal error";

			logger.error({ err: errorMessage, externalId }, "Failed to update user tags in OneSignal");

			return {
				success: false,
				error: errorMessage,
			};
		}
	}
}

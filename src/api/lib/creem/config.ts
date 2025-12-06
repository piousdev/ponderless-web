/**
 * Creem configuration constants.
 * Environment variables are read directly (Bun auto-loads .env).
 */

function getEnvOrThrow(key: string): string {
	const value = process.env[key];
	if (!value) throw new Error(`Missing required environment variable: ${key}`);
	return value;
}

function getEnvOptional(key: string): string | undefined {
	return process.env[key];
}

/**
 * Creem API configuration.
 */
export const creemConfig = {
	/** Creem API key for authentication */
	get apiKey(): string {
		return getEnvOrThrow("CREEM_API_KEY");
	},

	/** Webhook secret for signature verification */
	get webhookSecret(): string {
		return getEnvOrThrow("CREEM_WEBHOOK_SECRET");
	},

	/** Optional: Comma-separated list of allowed Creem webhook IPs */
	get webhookAllowedIps(): string[] | undefined {
		const ips = getEnvOptional("CREEM_WEBHOOK_IPS");
		return ips ? ips.split(",").map((ip) => ip.trim()) : undefined;
	},

	/** API base URL (defaults to production) */
	get apiBaseUrl(): string {
		return getEnvOptional("CREEM_API_URL") || "https://api.creem.io/v1";
	},

	/** Grace period in days for failed payments */
	gracePeriodDays: 7,

	/** Maximum webhook retry attempts */
	maxWebhookRetries: 5,

	/** Webhook timestamp tolerance in seconds (reject events older than this) */
	webhookTimestampToleranceSeconds: 300, // 5 minutes
} as const;

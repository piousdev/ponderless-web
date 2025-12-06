import * as crypto from "node:crypto";
import { creemConfig } from "./config";

/**
 * Verify Creem webhook signature.
 * Uses HMAC-SHA256 to verify the payload hasn't been tampered with.
 *
 * @param payload - Raw request body as string
 * @param signature - The creem-signature header value
 * @returns true if signature is valid
 */
export function verifyWebhookSignature(payload: string, signature: string): boolean {
	const expectedSignature = crypto
		.createHmac("sha256", creemConfig.webhookSecret)
		.update(payload)
		.digest("hex");

	// Use timing-safe comparison to prevent timing attacks
	try {
		return crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expectedSignature));
	} catch {
		// Buffers have different lengths
		return false;
	}
}

/**
 * Validate webhook timestamp to prevent replay attacks.
 * Rejects events older than the configured tolerance.
 *
 * @param eventTimestamp - The created_at timestamp from the webhook event (in milliseconds)
 * @returns true if timestamp is within tolerance
 */
export function validateWebhookTimestamp(eventTimestamp: number): boolean {
	const now = Date.now();
	const toleranceMs = creemConfig.webhookTimestampToleranceSeconds * 1000;
	const age = now - eventTimestamp;

	// Reject if event is too old OR if it's in the future (clock skew protection)
	return age >= 0 && age <= toleranceMs;
}

/**
 * Validate webhook source IP (optional security measure).
 *
 * @param ip - The request IP address
 * @returns true if IP is allowed (or if IP allowlist is not configured)
 */
export function validateWebhookIp(ip: string): boolean {
	const allowedIps = creemConfig.webhookAllowedIps;

	// If no allowlist configured, allow all IPs
	if (!allowedIps || allowedIps.length === 0) {
		return true;
	}

	return allowedIps.includes(ip);
}

/**
 * Calculate exponential backoff delay for webhook retry.
 *
 * @param retryCount - Current retry attempt (0-indexed)
 * @returns Delay in milliseconds
 */
export function calculateRetryDelay(retryCount: number): number {
	// Exponential backoff: 1min, 2min, 4min, 8min, 16min
	const baseDelayMs = 60 * 1000; // 1 minute
	const delay = baseDelayMs * 2 ** retryCount;
	// Add jitter (0-10% of delay) to prevent thundering herd
	const jitter = Math.random() * 0.1 * delay;
	return Math.min(delay + jitter, 30 * 60 * 1000); // Cap at 30 minutes
}

/**
 * Check if webhook should be retried.
 *
 * @param retryCount - Current retry count
 * @returns true if retry is allowed
 */
export function shouldRetryWebhook(retryCount: number): boolean {
	return retryCount < creemConfig.maxWebhookRetries;
}

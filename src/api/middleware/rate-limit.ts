import type { Context, MiddlewareHandler, Next } from "hono";
import { HTTPException } from "hono/http-exception";

/**
 * Simple in-memory rate limiter store.
 * For production, consider using Redis for distributed rate limiting.
 */
interface RateLimitStore {
	readonly count: number;
	readonly resetAt: number;
}

const store = new Map<string, RateLimitStore>();

// Clean up expired entries every 5 minutes
setInterval(
	() => {
		const now = Date.now();
		for (const [key, value] of store.entries()) {
			if (value.resetAt < now) {
				store.delete(key);
			}
		}
	},
	5 * 60 * 1000
);

/**
 * Rate limit configuration options.
 */
interface RateLimitOptions {
	/** Maximum number of requests allowed in the window */
	readonly limit: number;
	/** Time window in milliseconds (default: 60000ms = 1 minute) */
	readonly windowMs?: number;
	/** Key generator function (default: uses IP address) */
	readonly keyGenerator?: (c: Context) => string;
	/** Skip function - if returns true, rate limiting is skipped */
	readonly skip?: (c: Context) => boolean | Promise<boolean>;
	/** Message to return when rate limited */
	readonly message?: string;
}

/**
 * Get client IP from various headers and connection info.
 */
function getClientIP(c: Context): string {
	const forwarded = c.req.header("x-forwarded-for");
	if (forwarded) {
		const firstIP = forwarded.split(",")[0];
		return firstIP ? firstIP.trim() : "unknown";
	}

	const realIP = c.req.header("x-real-ip");
	if (realIP) {
		return realIP;
	}

	// Fallback to a generic key if no IP is available
	return "unknown";
}

/**
 * Rate limiting middleware factory.
 *
 * @example
 * ```ts
 * // Basic usage - 100 requests per minute
 * app.use('/api/*', rateLimit({ limit: 100 }));
 *
 * // Strict limit for auth endpoints
 * app.use('/api/auth/*', rateLimit({ limit: 10, windowMs: 60000 }));
 *
 * // Skip for authenticated users
 * app.use('/api/*', rateLimit({
 *   limit: 100,
 *   skip: (c) => c.get('user') !== null
 * }));
 * ```
 */
export function rateLimit(options: RateLimitOptions): MiddlewareHandler {
	const {
		limit,
		windowMs = 60000,
		keyGenerator = getClientIP,
		skip,
		message = "Too many requests, please try again later",
	} = options;

	return async (c: Context, next: Next) => {
		// Check if we should skip rate limiting
		if (skip) {
			const shouldSkip = await skip(c);
			if (shouldSkip) {
				await next();
				return;
			}
		}

		const key = `ratelimit:${keyGenerator(c)}`;
		const now = Date.now();
		const existing = store.get(key);

		// Check if we have an existing entry that hasn't expired
		if (existing && existing.resetAt > now) {
			if (existing.count >= limit) {
				// Rate limited
				c.header("X-RateLimit-Limit", String(limit));
				c.header("X-RateLimit-Remaining", "0");
				c.header("X-RateLimit-Reset", String(Math.ceil(existing.resetAt / 1000)));
				c.header("Retry-After", String(Math.ceil((existing.resetAt - now) / 1000)));

				throw new HTTPException(429, { message });
			}

			// Increment counter
			store.set(key, {
				count: existing.count + 1,
				resetAt: existing.resetAt,
			});

			c.header("X-RateLimit-Limit", String(limit));
			c.header("X-RateLimit-Remaining", String(limit - existing.count - 1));
			c.header("X-RateLimit-Reset", String(Math.ceil(existing.resetAt / 1000)));
		} else {
			// Create new entry
			const resetAt = now + windowMs;
			store.set(key, { count: 1, resetAt });

			c.header("X-RateLimit-Limit", String(limit));
			c.header("X-RateLimit-Remaining", String(limit - 1));
			c.header("X-RateLimit-Reset", String(Math.ceil(resetAt / 1000)));
		}

		await next();
	};
}

/**
 * Shadow ban store for repeat offenders.
 * Key: IP or user ID, Value: expiration timestamp
 */
const shadowBanStore = new Map<string, number>();

// Clean up expired shadow bans every 10 minutes
setInterval(
	() => {
		const now = Date.now();
		for (const [key, expiresAt] of shadowBanStore.entries()) {
			if (expiresAt < now) {
				shadowBanStore.delete(key);
			}
		}
	},
	10 * 60 * 1000
);

/**
 * Check if a key is shadow banned.
 * Shadow banned requests appear to succeed but are silently dropped.
 */
export function isShadowBanned(key: string): boolean {
	const expiresAt = shadowBanStore.get(key);
	if (!expiresAt) return false;
	if (expiresAt < Date.now()) {
		shadowBanStore.delete(key);
		return false;
	}
	return true;
}

/**
 * Add a key to the shadow ban list.
 * @param key - IP or user ID to ban
 * @param durationMs - Duration of ban in milliseconds (default: 24 hours)
 */
export function addShadowBan(key: string, durationMs = 24 * 60 * 60 * 1000): void {
	shadowBanStore.set(key, Date.now() + durationMs);
}

/**
 * Check if running in development mode
 */
const isDevelopment = process.env.NODE_ENV === "development";

/**
 * Pre-configured rate limiters for common use cases.
 */
export const rateLimiters = {
	/** General API rate limit: 100 requests per minute */
	api: rateLimit({ limit: 100, windowMs: 60000 }),

	/** Strict limit for auth endpoints: 10 requests per minute */
	auth: rateLimit({
		limit: isDevelopment ? 1000 : 10,
		windowMs: 60000,
		message: "Too many authentication attempts, please try again later",
	}),

	/** Very strict for password reset: 3 requests per hour */
	passwordReset: rateLimit({
		limit: 3,
		windowMs: 60 * 60 * 1000,
		message: "Too many password reset requests, please try again later",
	}),

	/** Email verification: 5 requests per hour */
	emailVerification: rateLimit({
		limit: 5,
		windowMs: 60 * 60 * 1000,
		message: "Too many verification requests, please try again later",
	}),

	/** Feedback submission: 5 requests per hour for authenticated users */
	feedbackAuth: rateLimit({
		limit: 5,
		windowMs: 60 * 60 * 1000,
		message: "Too many feedback submissions, please try again later",
	}),

	/** Feedback submission: 3 requests per hour for anonymous users (by IP) */
	feedbackAnon: rateLimit({
		limit: 3,
		windowMs: 60 * 60 * 1000,
		message: "Too many feedback submissions, please try again later",
	}),
} as const;

import type { MiddlewareHandler } from "hono";
import { secureHeaders as honoSecureHeaders } from "hono/secure-headers";

/**
 * Secure headers configuration options.
 */
interface SecureHeadersOptions {
	/** Enable Strict-Transport-Security header (default: true in production) */
	readonly hsts?: boolean;
	/** Enable Content-Security-Policy header (default: true) */
	readonly csp?: boolean;
	/** Enable X-Frame-Options header (default: true) */
	readonly frameOptions?: boolean;
	/** Enable X-Content-Type-Options header (default: true) */
	readonly contentTypeOptions?: boolean;
	/** Enable X-XSS-Protection header (default: false - deprecated) */
	readonly xssProtection?: boolean;
	/** Enable Referrer-Policy header (default: true) */
	readonly referrerPolicy?: boolean;
}

/**
 * Security headers middleware factory.
 * Applies common security headers to protect against XSS, clickjacking, etc.
 *
 * @example
 * ```ts
 * // Basic usage with defaults
 * app.use('*', secureHeaders());
 *
 * // Custom configuration
 * app.use('*', secureHeaders({ hsts: false }));
 * ```
 */
export function secureHeaders(options: SecureHeadersOptions = {}): MiddlewareHandler {
	const {
		hsts = process.env.NODE_ENV === "production",
		csp = true,
		frameOptions = true,
		contentTypeOptions = true,
		xssProtection = false, // Deprecated, modern browsers handle this
		referrerPolicy = true,
	} = options;

	return honoSecureHeaders({
		// Strict-Transport-Security
		// Forces HTTPS for 1 year, includes subdomains
		strictTransportSecurity: hsts ? "max-age=31536000; includeSubDomains" : false,

		// X-Frame-Options
		// Prevents clickjacking by disallowing framing
		xFrameOptions: frameOptions ? "DENY" : false,

		// X-Content-Type-Options
		// Prevents MIME type sniffing
		xContentTypeOptions: contentTypeOptions ? "nosniff" : false,

		// X-XSS-Protection
		// Deprecated but can still enable for older browsers
		xXssProtection: xssProtection ? "1; mode=block" : false,

		// Referrer-Policy
		// Controls how much referrer info is sent
		referrerPolicy: referrerPolicy ? "strict-origin-when-cross-origin" : false,

		// Content-Security-Policy
		// Restricts where resources can be loaded from
		contentSecurityPolicy: csp
			? {
					defaultSrc: ["'self'"],
					scriptSrc: ["'self'"],
					styleSrc: ["'self'", "'unsafe-inline'"],
					imgSrc: ["'self'", "data:", "https:"],
					fontSrc: ["'self'", "https:", "data:"],
					connectSrc: ["'self'", "https:"],
					frameSrc: ["'none'"],
					objectSrc: ["'none'"],
					baseUri: ["'self'"],
					formAction: ["'self'"],
					upgradeInsecureRequests: [],
				}
			: undefined,

		// Remove X-Powered-By header (handled automatically by Hono)
	});
}

/**
 * Pre-configured secure headers for different environments.
 */
export const secureHeadersPresets = {
	/** Strict security for production APIs */
	production: secureHeaders({
		hsts: true,
		csp: true,
		frameOptions: true,
		contentTypeOptions: true,
		referrerPolicy: true,
	}),

	/** Relaxed security for development */
	development: secureHeaders({
		hsts: false,
		csp: false, // CSP can interfere with dev tools
		frameOptions: true,
		contentTypeOptions: true,
		referrerPolicy: true,
	}),
} as const;

/**
 * Get the appropriate secure headers preset based on NODE_ENV.
 */
export function getSecureHeaders(): MiddlewareHandler {
	return process.env.NODE_ENV === "production"
		? secureHeadersPresets.production
		: secureHeadersPresets.development;
}

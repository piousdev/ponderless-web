import { networkInterfaces } from "node:os";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { admin, customSession, twoFactor } from "better-auth/plugins";
import { eq } from "drizzle-orm";

import { db } from "../../db";
import * as schema from "../../db/schema";
import { sendPasswordResetEmail, sendTwoFactorOTPEmail, sendVerificationEmail } from "../email";
import { logger } from "../logger";
import { isR2Configured, uploadImageFromUrl } from "../storage";

/**
 * Get all local network IP addresses for the current machine.
 * Used to allow mobile device access in development.
 */
function getLocalNetworkIPs(): string[] {
	const interfaces = networkInterfaces();
	const ips: string[] = [];

	for (const name of Object.keys(interfaces)) {
		const netInterface = interfaces[name];
		if (!netInterface) continue;

		for (const net of netInterface) {
			// Skip internal (loopback) and non-IPv4 addresses
			if (net.family === "IPv4" && !net.internal) {
				ips.push(net.address);
			}
		}
	}

	return ips;
}

/**
 * Build trusted origins list for Better Auth.
 *
 * In development (NODE_ENV !== 'production'):
 * - Includes localhost:3000
 * - Automatically includes all local network IPs (192.168.x.x, 10.x.x.x, etc.)
 *   This allows mobile device testing without hardcoding IPs
 *
 * In production:
 * - Uses FRONTEND_URL environment variable
 *
 * Additional origins can be added via TRUSTED_ORIGINS env var (comma-separated).
 */
function getTrustedOrigins(): string[] {
	const origins: string[] = [];
	const port = process.env.FRONTEND_PORT || "3000";

	// Always trust Apple for Sign In
	origins.push("https://appleid.apple.com");

	// Production: use explicit frontend URL
	if (process.env.NODE_ENV === "production") {
		const frontendUrl = process.env.FRONTEND_URL;
		if (frontendUrl) {
			origins.push(frontendUrl);
		}
	} else {
		// Development: trust localhost and all local network IPs
		origins.push(`http://localhost:${port}`);
		origins.push(`http://127.0.0.1:${port}`);

		// Add all local network IPs for mobile testing
		const localIPs = getLocalNetworkIPs();
		for (const ip of localIPs) {
			origins.push(`http://${ip}:${port}`);
		}

		if (localIPs.length > 0) {
			logger.debug(
				{ localIPs },
				"Added local network IPs to trusted origins for mobile development"
			);
		}
	}

	// Allow additional custom origins via environment variable
	const additionalOrigins = process.env.TRUSTED_ORIGINS;
	if (additionalOrigins) {
		const customOrigins = additionalOrigins
			.split(",")
			.map((o) => o.trim())
			.filter(Boolean);
		origins.push(...customOrigins);
	}

	return origins;
}

/**
 * Upload OAuth profile image to R2 if configured.
 * Falls back to original URL if R2 is not available.
 */
async function uploadProfileImage(imageUrl: string | undefined): Promise<string | undefined> {
	if (!imageUrl) return undefined;

	// Skip if R2 is not configured
	if (!isR2Configured()) {
		logger.debug("R2 not configured, using original OAuth image URL");
		return imageUrl;
	}

	try {
		const result = await uploadImageFromUrl(imageUrl, { folder: "avatars" });

		if (result.success && result.url) {
			logger.info(
				{ originalUrl: imageUrl, r2Url: result.url },
				"OAuth profile image uploaded to R2"
			);
			return result.url;
		}

		// Fall back to original URL on upload failure
		logger.warn({ error: result.error }, "Failed to upload OAuth image to R2, using original URL");
		return imageUrl;
	} catch (error) {
		logger.error({ error }, "Error uploading OAuth profile image");
		return imageUrl;
	}
}

/**
 * Better Auth configuration with Drizzle adapter.
 *
 * Features:
 * - Email/password authentication with bcrypt hashing
 * - Google and Apple OAuth social providers
 * - Two-factor authentication (TOTP, backup codes, device trust)
 * - Session management with device fingerprinting
 * - Admin plugin for role-based access control
 *
 * Roles: admin, moderator, premium, user
 */
export const auth = betterAuth({
	database: drizzleAdapter(db, {
		provider: "pg",
		schema: {
			user: schema.user,
			session: schema.session,
			account: schema.account,
			verification: schema.verification,
			twoFactor: schema.twoFactor,
		},
	}),

	plugins: [
		admin({
			defaultRole: "user",
			adminRoles: ["admin"],
		}),
		twoFactor({
			issuer: "Ponderless",
			// OTP configuration
			otpOptions: {
				// Send OTP via email as alternative to TOTP app
				sendOTP: async ({ user, otp }) => {
					void sendTwoFactorOTPEmail(user.email, otp);
				},
			},
		}),
		// Custom session plugin to include user profile data in session
		// This fetches the userProfile from the database on each session request
		// ensuring onboardingCompletedAt and other profile fields are available
		customSession(async ({ user, session }) => {
			const profiles = await db
				.select({
					onboardingCompletedAt: schema.userProfile.onboardingCompletedAt,
					onboardingStep: schema.userProfile.onboardingStep,
					onboardingData: schema.userProfile.onboardingData,
					timezone: schema.userProfile.timezone,
					locale: schema.userProfile.locale,
				})
				.from(schema.userProfile)
				.where(eq(schema.userProfile.userId, user.id))
				.limit(1);

			const profile = profiles[0] || null;

			return {
				user: {
					...user,
					profile,
				},
				session,
			};
		}),
	],

	emailAndPassword: {
		enabled: true,
		requireEmailVerification: true,
		minPasswordLength: 8,
		maxPasswordLength: 128,
		autoSignIn: true,
		resetPasswordTokenExpiresIn: 60 * 60, // 1 hour
		sendResetPassword: async ({ user, url }) => {
			void sendPasswordResetEmail(user.email, url);
		},
		password: {
			hash: async (password) => {
				return await Bun.password.hash(password, {
					algorithm: "bcrypt",
					cost: 10,
				});
			},
			verify: async ({ hash, password }) => {
				return await Bun.password.verify(password, hash);
			},
		},
	},

	emailVerification: {
		sendOnSignUp: true,
		autoSignInAfterVerification: true,
		sendVerificationEmail: async ({ user, url }) => {
			void sendVerificationEmail(user.email, url);
		},
	},

	socialProviders: {
		google: {
			clientId: process.env.GOOGLE_CLIENT_ID || "",
			clientSecret: process.env.GOOGLE_CLIENT_SECRET || "",
			// Upload profile image to R2 to avoid cookie size issues
			mapProfileToUser: async (profile) => {
				const image = await uploadProfileImage(profile.picture);
				return {
					image,
				};
			},
		},
		apple: {
			clientId: process.env.APPLE_CLIENT_ID || "",
			clientSecret: process.env.APPLE_CLIENT_SECRET || "",
			// Apple doesn't provide profile images by default
			// but we handle it here for consistency if scopes are extended
			mapProfileToUser: async (profile) => {
				// Apple profile may contain picture if additional scopes are requested
				const image = await uploadProfileImage((profile as { picture?: string }).picture);
				return {
					image,
				};
			},
		},
	},

	session: {
		expiresIn: 60 * 60 * 24 * 7, // 7 days
		updateAge: 60 * 60 * 24, // 1 day
		// Cookie cache improves performance by storing session data in a signed cookie
		// instead of querying the database on every request.
		// Disabled by default in development to avoid header overflow issues with OAuth
		// providers that return large profile images before R2 storage is configured.
		// Enable in production once R2_PUBLIC_URL is set for external image storage.
		// See: https://github.com/better-auth/better-auth/issues/5378
		cookieCache: {
			enabled: process.env.AUTH_COOKIE_CACHE_ENABLED === "true",
			maxAge: 60 * 5, // 5 minutes
		},
	},

	// Rate limiting configuration
	// Only rate limit security-sensitive endpoints, not general session checks
	// This prevents legitimate users from hitting limits during normal navigation
	// Server-side requests via auth.api bypass rate limiting
	rateLimit: {
		enabled: process.env.NODE_ENV === "production",
		window: 60, // 60 seconds
		max: 1000, // High default - most endpoints are safe to call frequently
		customRules: {
			// Disable rate limit for read-only session endpoints
			// These are called frequently by useSession() during navigation
			"/get-session": false,
			"/session": false,
			// Stricter limits ONLY for security-sensitive endpoints
			"/sign-in/*": {
				window: 60,
				max: 10, // 10 sign-in attempts per minute
			},
			"/sign-up/*": {
				window: 60,
				max: 5, // 5 sign-up attempts per minute
			},
			"/forgot-password": {
				window: 300, // 5 minutes
				max: 3, // 3 attempts per 5 minutes
			},
			"/reset-password": {
				window: 300, // 5 minutes
				max: 3, // 3 attempts per 5 minutes
			},
			"/change-password": {
				window: 60,
				max: 5, // 5 attempts per minute
			},
			"/two-factor/*": {
				window: 60,
				max: 10, // 10 2FA attempts per minute
			},
			"/verify-email": {
				window: 60,
				max: 10, // 10 attempts per minute
			},
		},
	},

	trustedOrigins: getTrustedOrigins(),

	advanced: {
		database: {
			// Use UUID for all tables to match existing schema
			generateId: "uuid",
		},
	},
});

export type Auth = typeof auth;

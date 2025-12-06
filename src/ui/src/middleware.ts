import { defineMiddleware } from "astro:middleware";

/**
 * Public routes that don't require session fetch for performance.
 * Session will still be fetched if cookies indicate a logged-in user.
 */
const PUBLIC_ROUTES = new Set([
	"/login",
	"/register",
	"/forgot-password",
	"/reset-password",
	"/terms",
	"/privacy",
]);

/**
 * Check if the request might have an auth session based on cookies.
 */
function mightHaveSession(request: Request): boolean {
	const cookies = request.headers.get("cookie") || "";
	// better-auth uses session cookies - check for common patterns
	return cookies.includes("better-auth") || cookies.includes("session");
}

/**
 * Astro middleware for Better Auth session management.
 *
 * Populates `Astro.locals.user` and `Astro.locals.session` on every request
 * by calling the auth API. This enables server-side auth checks in pages.
 *
 * Performance optimizations:
 * - Skips static assets
 * - Skips session fetch for public routes when no auth cookies present
 *
 * @example
 * ```astro
 * ---
 * const { user, session } = Astro.locals;
 *
 * if (!user) {
 *   return Astro.redirect('/login');
 * }
 * ---
 * ```
 */
export const onRequest = defineMiddleware(async (context, next) => {
	const pathname = context.url.pathname;

	// Skip auth check for static assets
	if (
		pathname.startsWith("/_astro/") ||
		pathname.startsWith("/favicon") ||
		pathname.endsWith(".js") ||
		pathname.endsWith(".css") ||
		pathname.endsWith(".png") ||
		pathname.endsWith(".svg") ||
		pathname.endsWith(".ico")
	) {
		return next();
	}

	// Skip session fetch for public routes when no auth cookies present
	if (PUBLIC_ROUTES.has(pathname) && !mightHaveSession(context.request)) {
		context.locals.user = null;
		context.locals.session = null;
		return next();
	}

	try {
		// In development, call API server directly to avoid circular proxy requests
		// In production, use the configured API URL
		const isDev = import.meta.env.DEV;
		const apiBase = isDev ? "http://localhost:8000/api" : import.meta.env.PUBLIC_API_URL || "/api";

		// Build the full session endpoint URL
		const sessionUrl = apiBase.startsWith("http")
			? `${apiBase}/auth/get-session`
			: `${context.url.origin}${apiBase}/auth/get-session`;

		// Forward cookies to the auth API with a timeout
		const controller = new AbortController();
		const timeout = setTimeout(() => controller.abort(), 5000);

		const response = await fetch(sessionUrl, {
			headers: {
				cookie: context.request.headers.get("cookie") || "",
			},
			signal: controller.signal,
		});

		clearTimeout(timeout);

		if (response.ok) {
			const data = await response.json();
			context.locals.user = data.user ?? null;
			context.locals.session = data.session ?? null;
		} else {
			context.locals.user = null;
			context.locals.session = null;
		}
	} catch {
		// Auth service unavailable - treat as unauthenticated
		context.locals.user = null;
		context.locals.session = null;
	}

	return next();
});

import { cors } from "hono/cors";

const ALLOWED_METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"] as const;

const ALLOWED_HEADERS = ["Content-Type", "Authorization", "X-Requested-With"] as const;

const MAX_AGE = 600 as const;

function getFrontendUrl(): string {
	const url = process.env.FRONTEND_URL;
	if (!url) {
		throw new Error("FRONTEND_URL environment variable is required");
	}
	return url;
}

export const corsMiddleware = cors({
	origin: getFrontendUrl(),
	allowMethods: [...ALLOWED_METHODS],
	allowHeaders: [...ALLOWED_HEADERS],
	maxAge: MAX_AGE,
	credentials: true,
});

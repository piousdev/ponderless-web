import { Hono } from "hono";

import { type AuthVariables, authHandler, sessionMiddleware } from "./lib/auth/middleware";
import { initializePush } from "./lib/push";
import {
	corsMiddleware,
	errorHandler,
	getSecureHeaders,
	notFoundHandler,
	requestLogger,
} from "./middleware";
import { routes } from "./routes";

// Initialize OneSignal push notifications
initializePush({
	appId: process.env.ONESIGNAL_APP_ID ?? "",
	restApiKey: process.env.ONESIGNAL_REST_API_KEY ?? "",
});

function createApp(): Hono<{ Variables: AuthVariables }> {
	const app = new Hono<{ Variables: AuthVariables }>();

	// Security & logging middleware
	app.use("*", requestLogger);
	app.use("*", corsMiddleware);
	app.use("*", getSecureHeaders());
	app.use("*", sessionMiddleware);

	// Rate limiting is handled by better-auth's built-in rate limiter
	// configured in lib/auth/index.ts with customRules for sensitive endpoints

	// Better Auth routes
	app.on(["POST", "GET"], "/api/auth/*", authHandler);

	// Application routes
	app.route("/", routes);

	app.onError(errorHandler);
	app.notFound(notFoundHandler);

	return app;
}

export const app = createApp();

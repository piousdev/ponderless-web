import { Hono } from "hono";
import type { AuthVariables } from "../../lib/auth/middleware";
import { requireAuth, sessionMiddleware } from "../../lib/auth/middleware";
import { rateLimiters } from "../../middleware/rate-limit";
import { createAppFeedback } from "./app-create";
import { listAppFeedback } from "./app-list";
import { createExerciseFeedback } from "./exercise-create";
import { listExerciseFeedback } from "./exercise-list";

const feedbackRoutes = new Hono<{ Variables: AuthVariables }>();

// Session middleware for all routes (handles auth optionally)
feedbackRoutes.use("*", sessionMiddleware);

// ============================================================================
// Exercise Feedback Routes
// ============================================================================

// POST /api/feedback/exercise - Create exercise feedback (requires auth)
feedbackRoutes.post("/exercise", requireAuth, rateLimiters.feedbackAuth, createExerciseFeedback);

// GET /api/feedback/exercise - List user's exercise feedback (requires auth)
feedbackRoutes.get("/exercise", requireAuth, listExerciseFeedback);

// ============================================================================
// App Feedback Routes
// ============================================================================

// POST /api/feedback/app - Create app feedback (anonymous allowed)
// Use different rate limiters based on auth status
feedbackRoutes.post(
	"/app",
	async (c, next) => {
		const user = c.get("user");
		if (user) {
			// Authenticated users get higher limits
			return rateLimiters.feedbackAuth(c, next);
		}
		// Anonymous users get stricter limits
		return rateLimiters.feedbackAnon(c, next);
	},
	createAppFeedback
);

// GET /api/feedback/app - List user's app feedback (requires auth)
feedbackRoutes.get("/app", requireAuth, listAppFeedback);

export { feedbackRoutes };

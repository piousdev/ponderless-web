import { Hono } from "hono";
import type { AuthVariables } from "../../lib/auth/middleware";
import { requireAuth } from "../../lib/auth/middleware";
import { getLearningProfileHandler } from "./learning-profile";
import {
	getExerciseRecommendationsHandler,
	getModuleRecommendationsHandler,
} from "./recommendations";

const adaptiveRoutes = new Hono<{ Variables: AuthVariables }>();

// All adaptive routes require authentication
adaptiveRoutes.use("*", requireAuth);

// GET /api/adaptive/learning-profile - Get user's learning profile (positive framing)
adaptiveRoutes.get("/learning-profile", getLearningProfileHandler);

// GET /api/adaptive/recommendations/exercises - Get recommended exercises for practice
adaptiveRoutes.get("/recommendations/exercises", getExerciseRecommendationsHandler);

// GET /api/adaptive/recommendations/modules - Get module focus recommendations
adaptiveRoutes.get("/recommendations/modules", getModuleRecommendationsHandler);

export { adaptiveRoutes };

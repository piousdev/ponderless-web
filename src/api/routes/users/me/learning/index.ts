import { Hono } from "hono";
import { type AuthVariables, requireAuth } from "../../../../lib/auth/middleware";
import { getLearningPreferences } from "./get";
import { updateLearningPreferences } from "./patch";

const learningRoutes = new Hono<{ Variables: AuthVariables }>();

// All routes require authentication
learningRoutes.use("*", requireAuth);

// GET /api/users/me/learning - Get learning preferences
learningRoutes.get("/", getLearningPreferences);

// PATCH /api/users/me/learning - Update learning preferences
learningRoutes.patch("/", updateLearningPreferences);

export { learningRoutes };

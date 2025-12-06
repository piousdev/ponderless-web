import { Hono } from "hono";
import { type AuthVariables, requireAuth } from "../../../../lib/auth/middleware";
import { getProfile } from "./get";
import { completeOnboarding, updateOnboarding } from "./onboarding";
import { updateProfile } from "./patch";

const profileRoutes = new Hono<{ Variables: AuthVariables }>();

// All routes require authentication
profileRoutes.use("*", requireAuth);

// GET /api/users/me/profile - Get full profile
profileRoutes.get("/", getProfile);

// PATCH /api/users/me/profile - Update profile (timezone, locale, country)
profileRoutes.patch("/", updateProfile);

// PATCH /api/users/me/profile/onboarding - Update onboarding step/data
profileRoutes.patch("/onboarding", updateOnboarding);

// POST /api/users/me/profile/onboarding/complete - Mark onboarding complete
profileRoutes.post("/onboarding/complete", completeOnboarding);

export { profileRoutes };

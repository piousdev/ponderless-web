import { Hono } from "hono";
import type { AuthVariables } from "../../lib/auth/middleware";
import { requireAuth, sessionMiddleware } from "../../lib/auth/middleware";
import { completeAssessment, saveProgress, startAssessment } from "./attempts";
import { getAssessmentById, getNextAssessmentDates, listAssessmentHistory } from "./history";
import { getAssessmentTypeBySlug, listAssessmentTypes } from "./types";

const assessmentsRoutes = new Hono<{ Variables: AuthVariables }>();

// Apply session middleware to all routes for optional auth on public routes
assessmentsRoutes.use("*", sessionMiddleware);

// ============================================================================
// Assessment Types (Public)
// ============================================================================

// GET /api/assessments/types - List available assessment types
assessmentsRoutes.get("/types", listAssessmentTypes);

// GET /api/assessments/types/:slug - Get assessment type details with questions
assessmentsRoutes.get("/types/:slug", getAssessmentTypeBySlug);

// ============================================================================
// Assessment Attempts (Authenticated)
// ============================================================================

// POST /api/assessments/start - Start a new assessment
assessmentsRoutes.post("/start", requireAuth, startAssessment);

// PATCH /api/assessments/:id - Save progress (partial responses)
assessmentsRoutes.patch("/:id", requireAuth, saveProgress);

// POST /api/assessments/:id/complete - Submit and score the assessment
assessmentsRoutes.post("/:id/complete", requireAuth, completeAssessment);

// ============================================================================
// Assessment History (Authenticated)
// ============================================================================

// GET /api/assessments/history - List completed assessments
assessmentsRoutes.get("/history", requireAuth, listAssessmentHistory);

// GET /api/assessments/next - Get next available assessment dates
assessmentsRoutes.get("/next", requireAuth, getNextAssessmentDates);

// GET /api/assessments/:id - Get a specific assessment result
assessmentsRoutes.get("/:id", requireAuth, getAssessmentById);

export { assessmentsRoutes };

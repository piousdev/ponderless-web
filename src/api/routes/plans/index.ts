import { Hono } from "hono";
import { getPlanBySlug, listPlans } from "./get";

const plansRoutes = new Hono();

// Public endpoints - no authentication required

// GET /api/plans - List all active plans
plansRoutes.get("/", listPlans);

// GET /api/plans/:slug - Get single plan by slug
plansRoutes.get("/:slug", getPlanBySlug);

export { plansRoutes };

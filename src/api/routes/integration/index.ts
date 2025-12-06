import { Hono } from "hono";
import type { AuthVariables } from "../../lib/auth/middleware";
import { requireAuth } from "../../lib/auth/middleware";
import { type BillingVariables, loadSubscription } from "../../middleware/billing";
import { getAvailableIntegrations } from "./available";
import { getIntegrationByWeek } from "./by-week";
import { getCurrentIntegration } from "./current";

const integrationRoutes = new Hono<{ Variables: AuthVariables & BillingVariables }>();

// All integration routes require authentication
integrationRoutes.use("*", requireAuth);
integrationRoutes.use("*", loadSubscription);

// GET /api/integration/current - Get current week's integration exercise
integrationRoutes.get("/current", getCurrentIntegration);

// GET /api/integration/available - List available integration exercises
integrationRoutes.get("/available", getAvailableIntegrations);

// GET /api/integration/week/:date - Get integration exercise for specific week
integrationRoutes.get("/week/:date", getIntegrationByWeek);

export { integrationRoutes };

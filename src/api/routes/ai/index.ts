import { Hono } from "hono";
import type { AuthVariables } from "../../lib/auth/middleware";
import { requireAuth } from "../../lib/auth/middleware";
import { requireSubscription } from "../../middleware/auth-guards";
import { generateAnalysisSummary, generateQuestion } from "./causal-analysis";

const aiRoutes = new Hono<{ Variables: AuthVariables }>();

// All AI routes require authentication
aiRoutes.use("*", requireAuth);

// Causal Analysis routes (adaptive root cause analysis)
// Premium feature: requires active subscription
aiRoutes.use("/causal-analysis/*", requireSubscription);
aiRoutes.post("/causal-analysis/question", generateQuestion);
aiRoutes.post("/causal-analysis/summary", generateAnalysisSummary);

export { aiRoutes };

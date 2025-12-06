import { Hono } from "hono";
import { type AuthVariables, requireAuth } from "../../lib/auth/middleware";
import { getMe } from "./get";

const meRoutes = new Hono<{ Variables: AuthVariables }>();

// All routes in this group require authentication
meRoutes.use("*", requireAuth);

meRoutes.get("/", getMe);

export { meRoutes };

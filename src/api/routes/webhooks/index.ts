import { Hono } from "hono";
import { handleCreemWebhook } from "./creem";

const webhooksRoutes = new Hono();

// POST /api/webhooks/creem - Handle Creem payment webhooks
// Note: No authentication - webhooks verify via signature
webhooksRoutes.post("/creem", handleCreemWebhook);

export { webhooksRoutes };

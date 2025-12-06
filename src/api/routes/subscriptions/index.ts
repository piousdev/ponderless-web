import { Hono } from "hono";
import { requireAuth } from "../../lib/auth/middleware";
import { getCustomerPortal, getMySubscription } from "./get";
import {
	cancelSubscription,
	cancelSubscriptionImmediate,
	changePlan,
	createCheckout,
	pauseSubscription,
	resumeSubscription,
	unpauseSubscription,
} from "./post";

const subscriptionsRoutes = new Hono();

// All subscription endpoints require authentication
subscriptionsRoutes.use("/*", requireAuth);

// GET endpoints
// GET /api/subscriptions/me - Get current user's subscription
subscriptionsRoutes.get("/me", getMySubscription);

// GET /api/subscriptions/portal - Get customer portal URL
subscriptionsRoutes.get("/portal", getCustomerPortal);

// POST endpoints
// POST /api/subscriptions/checkout - Create checkout session
subscriptionsRoutes.post("/checkout", createCheckout);

// POST /api/subscriptions/cancel - Cancel subscription at period end
subscriptionsRoutes.post("/cancel", cancelSubscription);

// POST /api/subscriptions/cancel/immediate - Cancel subscription immediately
subscriptionsRoutes.post("/cancel/immediate", cancelSubscriptionImmediate);

// POST /api/subscriptions/resume - Resume canceled subscription
subscriptionsRoutes.post("/resume", resumeSubscription);

// POST /api/subscriptions/pause - Pause subscription (premium)
subscriptionsRoutes.post("/pause", pauseSubscription);

// POST /api/subscriptions/unpause - Unpause subscription
subscriptionsRoutes.post("/unpause", unpauseSubscription);

// POST /api/subscriptions/change-plan - Change subscription plan
subscriptionsRoutes.post("/change-plan", changePlan);

export { subscriptionsRoutes };

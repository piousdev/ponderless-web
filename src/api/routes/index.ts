import { Hono } from "hono";
import { accountRoutes } from "./account";
import { achievementsRoutes } from "./achievements";
import { activityRoutes } from "./activity";
import { adaptiveRoutes } from "./adaptive";
import { adminRoutes } from "./admin";
import { aiRoutes } from "./ai";
import { assessmentsRoutes } from "./assessments";
import { attemptsRoutes } from "./attempts";
import { dailyRoutes } from "./daily";
import { exerciseSessionsRoutes } from "./exercise-sessions";
import { exercisesRoutes } from "./exercises";
import { feedbackRoutes } from "./feedback";
import { healthRoutes } from "./health";
import { integrationRoutes } from "./integration";
import { invoicesRoutes } from "./invoices";
import { meRoutes } from "./me";
import { modulesRoutes } from "./modules";
import { notificationsRoutes } from "./notifications";
import { plansRoutes } from "./plans";
import { pushRoutes } from "./push";
import { sessionsRoutes } from "./sessions";
import { statsRoutes } from "./stats";
import { streaksRoutes } from "./streaks";
import { subscriptionsRoutes } from "./subscriptions";
import { usersRouter } from "./users";
import { webhooksRoutes } from "./webhooks";

const routes = new Hono();

routes.route("/health", healthRoutes);
routes.route("/api/me", meRoutes);
routes.route("/api/sessions", sessionsRoutes);
routes.route("/api/account", accountRoutes);
routes.route("/api/users", usersRouter);

// Assessment routes
routes.route("/api/assessments", assessmentsRoutes);

// Billing routes
routes.route("/api/plans", plansRoutes);
routes.route("/api/subscriptions", subscriptionsRoutes);
routes.route("/api/invoices", invoicesRoutes);
routes.route("/api/webhooks", webhooksRoutes);

// Content routes
routes.route("/api/modules", modulesRoutes);
routes.route("/api/exercises", exercisesRoutes);
routes.route("/api/daily", dailyRoutes);
routes.route("/api/integration", integrationRoutes);

// Progress routes
routes.route("/api/attempts", attemptsRoutes);
routes.route("/api/exercise-sessions", exerciseSessionsRoutes);
routes.route("/api/activity", activityRoutes);
routes.route("/api/stats", statsRoutes);
routes.route("/api/streaks", streaksRoutes);
routes.route("/api/achievements", achievementsRoutes);

// Adaptive learning routes
routes.route("/api/adaptive", adaptiveRoutes);

// Notification routes
routes.route("/api/notifications", notificationsRoutes);
routes.route("/api/push", pushRoutes);

// Feedback routes
routes.route("/api/feedback", feedbackRoutes);

// Admin routes (protected by requireAdmin middleware)
routes.route("/api/admin", adminRoutes);

// AI routes (for AI-powered exercises)
routes.route("/api/ai", aiRoutes);

export { routes };

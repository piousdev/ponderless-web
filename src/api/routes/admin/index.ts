/**
 * Admin Routes
 *
 * All admin-only routes are protected by requireAuth + requireAdmin middleware.
 *
 * Phase 14 Admin API:
 * - Content Management: /exercises, /modules, /ai-templates
 * - User Management: /users
 * - Feedback Review: /feedback
 * - Analytics: /analytics
 * - System: /jobs, /batch-jobs, /feature-flags, /settings
 */

import { Hono } from "hono";
import type { AuthVariables } from "../../lib/auth/middleware";
import { requireAuth } from "../../lib/auth/middleware";
import { auditLogMiddleware } from "../../middleware/audit-log";
import { requireAdmin } from "../../middleware/auth-guards";

// Route imports
import { adminAiTemplateRoutes } from "./ai-templates";
import { adminAnalyticsRoutes } from "./analytics";
import { adminAuditLogRoutes } from "./audit-log";
import { adminBatchJobRoutes } from "./batch-jobs";
import { adminDashboardRoutes } from "./dashboard";
import { adminExerciseRoutes } from "./exercises";
import { adminFeatureFlagRoutes } from "./feature-flags";
import { adminFeedbackRoutes } from "./feedback";
import { adminJobRoutes } from "./jobs";
import { adminModuleRoutes } from "./modules";
import { adminPlanRoutes } from "./plans";
import { adminSettingRoutes } from "./settings";
import { adminSubscriptionRoutes } from "./subscriptions";
import { adminUserRoutes } from "./users";

export const adminRoutes = new Hono<{ Variables: AuthVariables }>();

// Apply auth + admin middleware to all admin routes
adminRoutes.use("/*", requireAuth);
adminRoutes.use("/*", requireAdmin);
adminRoutes.use("/*", auditLogMiddleware);

// Content Management (14.1)
adminRoutes.route("/exercises", adminExerciseRoutes);
adminRoutes.route("/modules", adminModuleRoutes);
adminRoutes.route("/ai-templates", adminAiTemplateRoutes);

// User Management (14.2)
adminRoutes.route("/users", adminUserRoutes);

// Feedback Review (14.3)
adminRoutes.route("/feedback", adminFeedbackRoutes);

// Analytics (14.4)
adminRoutes.route("/analytics", adminAnalyticsRoutes);

// Dashboard (Admin Panel)
adminRoutes.route("/dashboard", adminDashboardRoutes);

// System (14.5)
adminRoutes.route("/jobs", adminJobRoutes);
adminRoutes.route("/batch-jobs", adminBatchJobRoutes);
adminRoutes.route("/feature-flags", adminFeatureFlagRoutes);
adminRoutes.route("/settings", adminSettingRoutes);
adminRoutes.route("/plans", adminPlanRoutes);
adminRoutes.route("/audit-log", adminAuditLogRoutes);
adminRoutes.route("/subscriptions", adminSubscriptionRoutes);

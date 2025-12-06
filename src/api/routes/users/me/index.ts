import { Hono } from "hono";
import { type AuthVariables, requireAuth } from "../../../lib/auth/middleware";
import { activityRoutes } from "./activity";
import { apiKeysRoutes } from "./api-keys";
import { avatarRoutes } from "./avatar";
import { consentsRoutes } from "./consents";
import { dataExportRoutes } from "./data-export";
import { deleteCurrentUser } from "./delete";
import { changeEmail } from "./email";
// Main user handlers
import { getCurrentUser } from "./get";
import { learningRoutes } from "./learning";
import { notificationsRoutes } from "./notifications";
import { updateCurrentUser } from "./patch";
// Subroutes
import { profileRoutes } from "./profile";
import { securityRoutes } from "./security";
import { sessionsRoutes } from "./sessions";

const usersRoutes = new Hono<{ Variables: AuthVariables }>();

// All routes require authentication
usersRoutes.use("*", requireAuth);

// =============================================================================
// 3.1 User Profile (Base)
// =============================================================================

// GET /api/users/me - Get current user with profile
usersRoutes.get("/", getCurrentUser);

// PATCH /api/users/me - Update name, image
usersRoutes.patch("/", updateCurrentUser);

// PATCH /api/users/me/email - Change email address
usersRoutes.patch("/email", changeEmail);

// DELETE /api/users/me - Delete account
usersRoutes.delete("/", deleteCurrentUser);

// =============================================================================
// Subroutes
// =============================================================================

// 3.2 Profile Extended
usersRoutes.route("/profile", profileRoutes);

// 3.3 Notification Preferences
usersRoutes.route("/notifications", notificationsRoutes);

// 3.4 Learning Preferences
usersRoutes.route("/learning", learningRoutes);

// 3.6 Session Management
usersRoutes.route("/sessions", sessionsRoutes);

// 3.7 Activity Log
usersRoutes.route("/activity", activityRoutes);

// 3.8 Security Settings
usersRoutes.route("/security", securityRoutes);

// 3.9 Avatar Upload
usersRoutes.route("/avatar", avatarRoutes);

// 3.5 GDPR - Data Export
usersRoutes.route("/data-export", dataExportRoutes);

// 3.5 GDPR - Consents
usersRoutes.route("/consents", consentsRoutes);

// 3.10 API Keys
usersRoutes.route("/api-keys", apiKeysRoutes);

export { usersRoutes };

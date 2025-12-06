import { Hono } from "hono";
import { type AuthVariables, requireAuth } from "../../lib/auth/middleware";
import { deleteAccount } from "./delete";
import { getExportStatus, requestDataExport } from "./export";
import { getLinkedAccounts } from "./get";
import { updateProfile } from "./patch";

const accountRoutes = new Hono<{ Variables: AuthVariables }>();

// All routes in this group require authentication
accountRoutes.use("*", requireAuth);

// GET /api/account/linked - List linked OAuth accounts
accountRoutes.get("/linked", getLinkedAccounts);

// PATCH /api/account/profile - Update user profile
accountRoutes.patch("/profile", updateProfile);

// DELETE /api/account - Delete user account
accountRoutes.delete("/", deleteAccount);

// POST /api/account/export - Request data export
accountRoutes.post("/export", requestDataExport);

// GET /api/account/export - Get export status
accountRoutes.get("/export", getExportStatus);

export { accountRoutes };

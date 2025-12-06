/**
 * Admin Settings Routes
 *
 * GET /admin/settings — list settings
 * PATCH /admin/settings/:key — update setting
 */

import { eq } from "drizzle-orm";
import { Hono } from "hono";
import { db } from "../../db";
import { setting } from "../../db/schema";
import type { AuthVariables } from "../../lib/auth/middleware";
import { logger } from "../../lib/logger";
import {
	BatchSettingsSchema,
	CreateSettingSchema,
	UpdateSettingSchema,
} from "../../lib/validations/admin";
import { createChangeDiff, logAuditEntry } from "../../middleware/audit-log";
import { requirePermission } from "../../middleware/auth-guards";

export const adminSettingRoutes = new Hono<{ Variables: AuthVariables }>();

/**
 * GET /admin/settings — List all settings
 * Requires: system:read permission
 */
adminSettingRoutes.get("/", requirePermission("system:read"), async (c) => {
	const category = c.req.query("category");

	let query = db.select().from(setting);

	if (category) {
		query = query.where(eq(setting.category, category)) as typeof query;
	}

	const settings = await query.orderBy(setting.category, setting.key);

	// Group by category
	const grouped = settings.reduce(
		(acc, s) => {
			const category = s.category;
			if (!acc[category]) {
				acc[category] = [];
			}
			acc[category]?.push(s);
			return acc;
		},
		{} as Record<string, typeof settings>
	);

	return c.json({
		success: true,
		data: settings,
		grouped,
		categories: Object.keys(grouped),
	});
});

/**
 * POST /admin/settings — Create a new setting
 * Requires: system:write permission
 */
adminSettingRoutes.post("/", requirePermission("system:write"), async (c) => {
	const admin = c.get("user");
	const body = await c.req.json();

	const parsed = CreateSettingSchema.safeParse(body);
	if (!parsed.success) {
		return c.json({ success: false, error: parsed.error.flatten() }, 400);
	}

	const data = parsed.data;

	// Check if key already exists
	const existing = await db
		.select({ id: setting.id })
		.from(setting)
		.where(eq(setting.key, data.key))
		.limit(1);

	if (existing.length > 0) {
		return c.json({ success: false, error: "Setting with this key already exists" }, 409);
	}

	const [created] = await db
		.insert(setting)
		.values({
			key: data.key,
			value: data.value,
			valueType: data.valueType,
			description: data.description,
			category: data.category,
			isPublic: data.isPublic,
		})
		.returning();

	await logAuditEntry(c, {
		action: "setting:update",
		resourceType: "setting",
		resourceId: created?.id,
		changes: { after: data as Record<string, unknown> },
	});

	logger.info({ settingKey: data.key, createdBy: admin?.id }, "Setting created");

	return c.json({ success: true, data: created }, 201);
});

/**
 * GET /admin/settings/:key — Get a specific setting
 * Requires: system:read permission
 */
adminSettingRoutes.get("/:key", requirePermission("system:read"), async (c) => {
	const key = c.req.param("key");

	const [s] = await db.select().from(setting).where(eq(setting.key, key)).limit(1);

	if (!s) {
		return c.json({ success: false, error: "Setting not found" }, 404);
	}

	return c.json({ success: true, data: s });
});

/**
 * PATCH /admin/settings/:key — Update a setting
 * Requires: system:write permission
 */
adminSettingRoutes.patch("/:key", requirePermission("system:write"), async (c) => {
	const admin = c.get("user");
	const key = c.req.param("key");

	const body = await c.req.json();
	const parsed = UpdateSettingSchema.safeParse(body);
	if (!parsed.success) {
		return c.json({ success: false, error: parsed.error.flatten() }, 400);
	}

	// Get current setting
	const [current] = await db.select().from(setting).where(eq(setting.key, key)).limit(1);

	if (!current) {
		return c.json({ success: false, error: "Setting not found" }, 404);
	}

	const data = parsed.data;

	// Build update object
	const updateData: Record<string, unknown> = {
		updatedAt: new Date(),
	};

	if (data.value !== undefined) updateData.value = data.value;
	if (data.description !== undefined) updateData.description = data.description;

	const [updated] = await db
		.update(setting)
		.set(updateData)
		.where(eq(setting.key, key))
		.returning();

	await logAuditEntry(c, {
		action: "setting:update",
		resourceType: "setting",
		resourceId: current.id,
		changes: createChangeDiff(
			current as Record<string, unknown>,
			updated as Record<string, unknown>
		),
	});

	logger.info({ settingKey: key, updatedBy: admin?.id }, "Setting updated");

	return c.json({ success: true, data: updated });
});

/**
 * DELETE /admin/settings/:key — Delete a setting
 * Requires: system:write permission
 */
adminSettingRoutes.delete("/:key", requirePermission("system:write"), async (c) => {
	const admin = c.get("user");
	const key = c.req.param("key");

	const [current] = await db.select().from(setting).where(eq(setting.key, key)).limit(1);

	if (!current) {
		return c.json({ success: false, error: "Setting not found" }, 404);
	}

	await db.delete(setting).where(eq(setting.key, key));

	await logAuditEntry(c, {
		action: "setting:update",
		resourceType: "setting",
		resourceId: current.id,
		changes: { before: current as Record<string, unknown> },
		metadata: { action: "delete" },
	});

	logger.info({ settingKey: key, deletedBy: admin?.id }, "Setting deleted");

	return c.json({ success: true, message: "Setting deleted" });
});

/**
 * POST /admin/settings/batch — Bulk update settings
 * Requires: system:write permission
 */
adminSettingRoutes.post("/batch", requirePermission("system:write"), async (c) => {
	const admin = c.get("user");
	const body = await c.req.json();

	const parsed = BatchSettingsSchema.safeParse(body);
	if (!parsed.success) {
		return c.json({ success: false, error: parsed.error.flatten() }, 400);
	}

	const { settings: updates } = parsed.data;
	const results: { key: string; success: boolean; error?: string }[] = [];

	for (const update of updates) {
		try {
			// Get current setting
			const [current] = await db.select().from(setting).where(eq(setting.key, update.key)).limit(1);

			if (!current) {
				results.push({ key: update.key, success: false, error: "Setting not found" });
				continue;
			}

			// Update the setting
			const [updated] = await db
				.update(setting)
				.set({
					value: update.value,
					updatedAt: new Date(),
				})
				.where(eq(setting.key, update.key))
				.returning();

			await logAuditEntry(c, {
				action: "setting:update",
				resourceType: "setting",
				resourceId: current.id,
				changes: createChangeDiff(
					current as Record<string, unknown>,
					updated as Record<string, unknown>
				),
				metadata: { batch: true },
			});

			results.push({ key: update.key, success: true });
		} catch {
			results.push({ key: update.key, success: false, error: "Failed to update" });
		}
	}

	const successCount = results.filter((r) => r.success).length;
	const failCount = results.filter((r) => !r.success).length;

	logger.info({ updatedBy: admin?.id, successCount, failCount }, "Batch settings update completed");

	return c.json({
		success: true,
		data: {
			results,
			summary: { total: updates.length, success: successCount, failed: failCount },
		},
	});
});

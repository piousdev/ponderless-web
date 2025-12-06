/**
 * Admin Feature Flag Routes
 *
 * GET /admin/feature-flags — list feature flags
 * PATCH /admin/feature-flags/:key — update feature flag
 */

import { eq } from "drizzle-orm";
import { Hono } from "hono";
import { db } from "../../db";
import { featureFlag } from "../../db/schema";
import type { AuthVariables } from "../../lib/auth/middleware";
import { logger } from "../../lib/logger";
import { CreateFeatureFlagSchema, UpdateFeatureFlagSchema } from "../../lib/validations/admin";
import { createChangeDiff, logAuditEntry } from "../../middleware/audit-log";
import { requirePermission } from "../../middleware/auth-guards";

export const adminFeatureFlagRoutes = new Hono<{ Variables: AuthVariables }>();

/**
 * GET /admin/feature-flags — List all feature flags
 * Requires: system:read permission
 */
adminFeatureFlagRoutes.get("/", requirePermission("system:read"), async (c) => {
	const flags = await db.select().from(featureFlag).orderBy(featureFlag.key);

	// Calculate flag age for cleanup warnings
	const now = Date.now();
	const ninetyDays = 90 * 24 * 60 * 60 * 1000;

	const flagsWithMeta = flags.map((flag) => {
		const age = now - flag.createdAt.getTime();
		const isStale = age > ninetyDays;

		return {
			...flag,
			meta: {
				ageInDays: Math.floor(age / (24 * 60 * 60 * 1000)),
				isStale,
				staleWarning: isStale
					? "This flag is over 90 days old. Consider cleaning up if feature is fully rolled out."
					: null,
			},
		};
	});

	return c.json({
		success: true,
		data: flagsWithMeta,
		summary: {
			total: flags.length,
			enabled: flags.filter((f) => f.enabled).length,
			disabled: flags.filter((f) => !f.enabled).length,
			stale: flagsWithMeta.filter((f) => f.meta.isStale).length,
		},
	});
});

/**
 * POST /admin/feature-flags — Create a new feature flag
 * Requires: system:write permission
 */
adminFeatureFlagRoutes.post("/", requirePermission("system:write"), async (c) => {
	const admin = c.get("user");
	const body = await c.req.json();

	const parsed = CreateFeatureFlagSchema.safeParse(body);
	if (!parsed.success) {
		return c.json({ success: false, error: parsed.error.flatten() }, 400);
	}

	const data = parsed.data;

	// Check if key already exists
	const existing = await db
		.select({ id: featureFlag.id })
		.from(featureFlag)
		.where(eq(featureFlag.key, data.key))
		.limit(1);

	if (existing.length > 0) {
		return c.json({ success: false, error: "Feature flag with this key already exists" }, 409);
	}

	const [created] = await db
		.insert(featureFlag)
		.values({
			key: data.key,
			name: data.name,
			description: data.description,
			enabled: data.enabled,
			targetingRules: data.targetingRules,
			startAt: data.startAt ? new Date(data.startAt) : null,
			endAt: data.endAt ? new Date(data.endAt) : null,
		})
		.returning();

	await logAuditEntry(c, {
		action: "feature-flag:update",
		resourceType: "feature-flag",
		resourceId: created?.id,
		changes: { after: data as Record<string, unknown> },
	});

	logger.info({ flagKey: data.key, createdBy: admin?.id }, "Feature flag created");

	return c.json({ success: true, data: created }, 201);
});

/**
 * GET /admin/feature-flags/:key — Get a specific feature flag
 * Requires: system:read permission
 */
adminFeatureFlagRoutes.get("/:key", requirePermission("system:read"), async (c) => {
	const key = c.req.param("key");

	const [flag] = await db.select().from(featureFlag).where(eq(featureFlag.key, key)).limit(1);

	if (!flag) {
		return c.json({ success: false, error: "Feature flag not found" }, 404);
	}

	return c.json({ success: true, data: flag });
});

/**
 * PATCH /admin/feature-flags/:key — Update a feature flag
 * Requires: system:write permission
 */
adminFeatureFlagRoutes.patch("/:key", requirePermission("system:write"), async (c) => {
	const admin = c.get("user");
	const key = c.req.param("key");

	const body = await c.req.json();
	const parsed = UpdateFeatureFlagSchema.safeParse(body);
	if (!parsed.success) {
		return c.json({ success: false, error: parsed.error.flatten() }, 400);
	}

	// Get current flag
	const [current] = await db.select().from(featureFlag).where(eq(featureFlag.key, key)).limit(1);

	if (!current) {
		return c.json({ success: false, error: "Feature flag not found" }, 404);
	}

	const data = parsed.data;

	// Build update object
	const updateData: Record<string, unknown> = {
		updatedAt: new Date(),
	};

	if (data.name !== undefined) updateData.name = data.name;
	if (data.description !== undefined) updateData.description = data.description;
	if (data.enabled !== undefined) updateData.enabled = data.enabled;
	if (data.targetingRules !== undefined) updateData.targetingRules = data.targetingRules;
	if (data.startAt !== undefined) updateData.startAt = data.startAt ? new Date(data.startAt) : null;
	if (data.endAt !== undefined) updateData.endAt = data.endAt ? new Date(data.endAt) : null;

	const [updated] = await db
		.update(featureFlag)
		.set(updateData)
		.where(eq(featureFlag.key, key))
		.returning();

	await logAuditEntry(c, {
		action: "feature-flag:update",
		resourceType: "feature-flag",
		resourceId: current.id,
		changes: createChangeDiff(
			current as Record<string, unknown>,
			updated as Record<string, unknown>
		),
	});

	logger.info(
		{ flagKey: key, updatedBy: admin?.id, enabled: data.enabled },
		"Feature flag updated"
	);

	return c.json({ success: true, data: updated });
});

/**
 * DELETE /admin/feature-flags/:key — Delete a feature flag
 * Requires: system:write permission
 */
adminFeatureFlagRoutes.delete("/:key", requirePermission("system:write"), async (c) => {
	const admin = c.get("user");
	const key = c.req.param("key");

	const [current] = await db.select().from(featureFlag).where(eq(featureFlag.key, key)).limit(1);

	if (!current) {
		return c.json({ success: false, error: "Feature flag not found" }, 404);
	}

	await db.delete(featureFlag).where(eq(featureFlag.key, key));

	await logAuditEntry(c, {
		action: "feature-flag:update",
		resourceType: "feature-flag",
		resourceId: current.id,
		changes: { before: current as Record<string, unknown> },
		metadata: { action: "delete" },
	});

	logger.info({ flagKey: key, deletedBy: admin?.id }, "Feature flag deleted");

	return c.json({ success: true, message: "Feature flag deleted" });
});

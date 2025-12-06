/**
 * Admin Module Management Routes
 *
 * GET /admin/modules — list modules with pagination and exercise count
 * GET /admin/modules/:id — get module details with statistics
 * POST /admin/modules — create module
 * PATCH /admin/modules/:id — update module
 * DELETE /admin/modules/:id — soft delete module
 * POST /admin/modules/reorder — reorder modules
 * GET /admin/modules/:id/exercises — get module exercises
 * POST /admin/modules/batch — bulk operations
 */

import { and, asc, count, desc, eq, ilike, inArray, or, sql } from "drizzle-orm";
import { Hono } from "hono";
import { db } from "../../db";
import { exercise, exerciseAttempt, module } from "../../db/schema";
import type { AuthVariables } from "../../lib/auth/middleware";
import { logger } from "../../lib/logger";
import { buildOffsetPaginatedResponse, parsePaginationParams } from "../../lib/pagination";
import {
	BatchModulesSchema,
	CreateModuleSchema,
	ListModulesQuerySchema,
	ReorderModulesSchema,
	UpdateModuleSchema,
	UUIDSchema,
} from "../../lib/validations/admin";
import { createChangeDiff, logAuditEntry } from "../../middleware/audit-log";
import { requirePermission } from "../../middleware/auth-guards";

export const adminModuleRoutes = new Hono<{ Variables: AuthVariables }>();

/**
 * GET /admin/modules — List all modules with pagination and exercise count
 * Requires: content:read permission
 */
adminModuleRoutes.get("/", requirePermission("content:read"), async (c) => {
	const query = c.req.query();
	const parsed = ListModulesQuerySchema.safeParse(query);

	if (!parsed.success) {
		return c.json({ success: false, error: parsed.error.flatten() }, 400);
	}

	const params = parsed.data;
	const paginationParams = parsePaginationParams(params);

	// Build where conditions
	const conditions = [];

	if (params.search) {
		conditions.push(
			or(ilike(module.name, `%${params.search}%`), ilike(module.slug, `%${params.search}%`))
		);
	}

	if (params.pipelinePhase) {
		conditions.push(eq(module.pipelinePhase, params.pipelinePhase));
	}

	if (params.active !== undefined) {
		conditions.push(eq(module.active, params.active));
	}

	const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

	// Get total count
	const [countResult] = await db.select({ count: count() }).from(module).where(whereClause);
	const total = countResult?.count || 0;

	// Determine sort order
	const sortColumn =
		params.sortBy === "name"
			? module.name
			: params.sortBy === "createdAt"
				? module.createdAt
				: params.sortBy === "totalExercises"
					? module.totalExercises
					: module.displayOrder;

	const orderBy = params.sortOrder === "desc" ? desc(sortColumn) : asc(sortColumn);

	// Fetch modules with exercise count
	const modules = await db
		.select({
			id: module.id,
			name: module.name,
			slug: module.slug,
			description: module.description,
			shortDescription: module.shortDescription,
			icon: module.icon,
			color: module.color,
			pipelinePhase: module.pipelinePhase,
			learningObjectives: module.learningObjectives,
			relatedModules: module.relatedModules,
			estimatedDurationMinutes: module.estimatedDurationMinutes,
			totalExercises: module.totalExercises,
			displayOrder: module.displayOrder,
			active: module.active,
			requiresSubscription: module.requiresSubscription,
			createdAt: module.createdAt,
			updatedAt: module.updatedAt,
		})
		.from(module)
		.where(whereClause)
		.orderBy(orderBy)
		.limit(paginationParams.limit)
		.offset(paginationParams.mode === "offset" ? paginationParams.offset : 0);

	return c.json({
		success: true,
		...buildOffsetPaginatedResponse(
			modules,
			total,
			paginationParams.limit,
			paginationParams.mode === "offset" ? paginationParams.offset : 0
		),
	});
});

/**
 * POST /admin/modules/reorder — Reorder modules
 * Requires: content:write permission
 *
 * NOTE: This route MUST be defined before /:id routes
 */
adminModuleRoutes.post("/reorder", requirePermission("content:write"), async (c) => {
	const user = c.get("user");
	const body = await c.req.json();

	const parsed = ReorderModulesSchema.safeParse(body);
	if (!parsed.success) {
		return c.json({ success: false, error: parsed.error.flatten() }, 400);
	}

	const { items } = parsed.data;

	// Update all display orders in a transaction
	await db.transaction(async (tx) => {
		for (const item of items) {
			await tx
				.update(module)
				.set({ displayOrder: item.displayOrder, updatedAt: new Date() })
				.where(eq(module.id, item.id));
		}
	});

	await logAuditEntry(c, {
		action: "module:reorder",
		resourceType: "module",
		changes: { after: { items: items.map((i) => ({ id: i.id, displayOrder: i.displayOrder })) } },
	});

	logger.info({ count: items.length, reorderedBy: user?.id }, "Modules reordered");

	return c.json({ success: true, message: `Reordered ${items.length} modules` });
});

/**
 * POST /admin/modules/batch — Bulk operations on modules
 * Requires: content:write permission
 *
 * NOTE: This route MUST be defined before /:id routes
 */
adminModuleRoutes.post("/batch", requirePermission("content:write"), async (c) => {
	const user = c.get("user");
	const body = await c.req.json();

	const parsed = BatchModulesSchema.safeParse(body);
	if (!parsed.success) {
		return c.json({ success: false, error: parsed.error.flatten() }, 400);
	}

	const { action, ids } = parsed.data;

	// Verify all modules exist
	const existingModules = await db
		.select({ id: module.id })
		.from(module)
		.where(inArray(module.id, ids));

	if (existingModules.length !== ids.length) {
		return c.json({ success: false, error: "Some modules not found" }, 404);
	}

	let affectedCount = 0;
	let auditAction: "module:batch_activate" | "module:batch_deactivate" | "module:batch_delete";

	if (action === "activate") {
		await db
			.update(module)
			.set({ active: true, updatedAt: new Date() })
			.where(inArray(module.id, ids));
		affectedCount = ids.length;
		auditAction = "module:batch_activate";
	} else if (action === "deactivate") {
		await db
			.update(module)
			.set({ active: false, updatedAt: new Date() })
			.where(inArray(module.id, ids));
		affectedCount = ids.length;
		auditAction = "module:batch_deactivate";
	} else {
		// delete - Soft delete (set active to false)
		await db
			.update(module)
			.set({ active: false, updatedAt: new Date() })
			.where(inArray(module.id, ids));
		affectedCount = ids.length;
		auditAction = "module:batch_delete";

		// Also deactivate linked exercises
		await db
			.update(exercise)
			.set({ active: false, updatedAt: new Date() })
			.where(inArray(exercise.moduleId, ids));
	}

	await logAuditEntry(c, {
		action: auditAction,
		resourceType: "module",
		changes: { after: { action, ids, affectedCount } },
	});

	logger.info({ action, count: affectedCount, performedBy: user?.id }, "Batch module operation");

	return c.json({
		success: true,
		message: `${action} completed for ${affectedCount} modules`,
		affectedCount,
	});
});

/**
 * GET /admin/modules/:id — Get module details with statistics
 * Requires: content:read permission
 */
adminModuleRoutes.get("/:id", requirePermission("content:read"), async (c) => {
	const moduleId = c.req.param("id");

	const idResult = UUIDSchema.safeParse(moduleId);
	if (!idResult.success) {
		return c.json({ success: false, error: "Invalid module ID" }, 400);
	}

	// Get module
	const [moduleData] = await db.select().from(module).where(eq(module.id, moduleId)).limit(1);

	if (!moduleData) {
		return c.json({ success: false, error: "Module not found" }, 404);
	}

	// Get exercise count
	const [exerciseCountResult] = await db
		.select({ count: count() })
		.from(exercise)
		.where(eq(exercise.moduleId, moduleId));

	// Get active exercise count
	const [activeExerciseCountResult] = await db
		.select({ count: count() })
		.from(exercise)
		.where(and(eq(exercise.moduleId, moduleId), eq(exercise.active, true)));

	// Get completion stats (total attempts for exercises in this module)
	const [completionStats] = await db
		.select({
			totalAttempts: count(),
			avgScore: sql<number>`AVG(${exerciseAttempt.score})`,
		})
		.from(exerciseAttempt)
		.innerJoin(exercise, eq(exerciseAttempt.exerciseId, exercise.id))
		.where(eq(exercise.moduleId, moduleId));

	return c.json({
		success: true,
		data: {
			...moduleData,
			stats: {
				exerciseCount: exerciseCountResult?.count || 0,
				activeExerciseCount: activeExerciseCountResult?.count || 0,
				totalAttempts: completionStats?.totalAttempts || 0,
				averageScore: completionStats?.avgScore
					? Number(completionStats.avgScore).toFixed(2)
					: null,
			},
		},
	});
});

/**
 * GET /admin/modules/:id/exercises — Get exercises for a module
 * Requires: content:read permission
 */
adminModuleRoutes.get("/:id/exercises", requirePermission("content:read"), async (c) => {
	const moduleId = c.req.param("id");

	const idResult = UUIDSchema.safeParse(moduleId);
	if (!idResult.success) {
		return c.json({ success: false, error: "Invalid module ID" }, 400);
	}

	// Verify module exists
	const [moduleData] = await db
		.select({ id: module.id })
		.from(module)
		.where(eq(module.id, moduleId))
		.limit(1);

	if (!moduleData) {
		return c.json({ success: false, error: "Module not found" }, 404);
	}

	// Parse pagination
	const query = c.req.query();
	const limit = Math.min(Number(query.limit) || 20, 100);
	const offset = Number(query.offset) || 0;

	// Get total count
	const [countResult] = await db
		.select({ count: count() })
		.from(exercise)
		.where(eq(exercise.moduleId, moduleId));

	const total = countResult?.count || 0;

	// Get exercises
	const exercises = await db
		.select({
			id: exercise.id,
			title: exercise.title,
			slug: exercise.slug,
			exerciseType: exercise.exerciseType,
			level: exercise.level,
			difficulty: exercise.difficulty,
			active: exercise.active,
			completionCount: exercise.completionCount,
			averageScore: exercise.averageScore,
			createdAt: exercise.createdAt,
			updatedAt: exercise.updatedAt,
		})
		.from(exercise)
		.where(eq(exercise.moduleId, moduleId))
		.orderBy(asc(exercise.level), asc(exercise.title))
		.limit(limit)
		.offset(offset);

	return c.json({
		success: true,
		...buildOffsetPaginatedResponse(exercises, total, limit, offset),
	});
});

/**
 * POST /admin/modules — Create a new module
 * Requires: content:write permission
 */
adminModuleRoutes.post("/", requirePermission("content:write"), async (c) => {
	const user = c.get("user");
	const body = await c.req.json();

	const parsed = CreateModuleSchema.safeParse(body);
	if (!parsed.success) {
		return c.json({ success: false, error: parsed.error.flatten() }, 400);
	}

	const data = parsed.data;

	// Check if slug already exists
	const existing = await db
		.select({ id: module.id })
		.from(module)
		.where(eq(module.slug, data.slug))
		.limit(1);

	if (existing.length > 0) {
		return c.json({ success: false, error: "Module with this slug already exists" }, 409);
	}

	const [created] = await db
		.insert(module)
		.values({
			name: data.name,
			slug: data.slug,
			description: data.description,
			shortDescription: data.shortDescription,
			icon: data.icon,
			color: data.color,
			pipelinePhase: data.pipelinePhase,
			learningObjectives: data.learningObjectives,
			relatedModules: data.relatedModules,
			estimatedDurationMinutes: data.estimatedDurationMinutes,
			displayOrder: data.displayOrder,
			requiresSubscription: data.requiresSubscription,
			active: true,
		})
		.returning();

	await logAuditEntry(c, {
		action: "module:create",
		resourceType: "module",
		resourceId: created?.id,
		changes: { after: data as Record<string, unknown> },
	});

	logger.info({ moduleId: created?.id, createdBy: user?.id }, "Module created");

	return c.json({ success: true, data: created }, 201);
});

/**
 * PATCH /admin/modules/:id — Update a module
 * Requires: content:write permission
 */
adminModuleRoutes.patch("/:id", requirePermission("content:write"), async (c) => {
	const user = c.get("user");
	const moduleId = c.req.param("id");

	const idResult = UUIDSchema.safeParse(moduleId);
	if (!idResult.success) {
		return c.json({ success: false, error: "Invalid module ID" }, 400);
	}

	const body = await c.req.json();
	const parsed = UpdateModuleSchema.safeParse(body);
	if (!parsed.success) {
		return c.json({ success: false, error: parsed.error.flatten() }, 400);
	}

	// Get current state for audit
	const [current] = await db.select().from(module).where(eq(module.id, moduleId)).limit(1);

	if (!current) {
		return c.json({ success: false, error: "Module not found" }, 404);
	}

	const data = parsed.data;

	// Check slug uniqueness if changing
	if (data.slug && data.slug !== current.slug) {
		const existing = await db
			.select({ id: module.id })
			.from(module)
			.where(eq(module.slug, data.slug))
			.limit(1);

		if (existing.length > 0) {
			return c.json({ success: false, error: "Module with this slug already exists" }, 409);
		}
	}

	const [updated] = await db
		.update(module)
		.set({
			...data,
			updatedAt: new Date(),
		})
		.where(eq(module.id, moduleId))
		.returning();

	await logAuditEntry(c, {
		action: "module:update",
		resourceType: "module",
		resourceId: moduleId,
		changes: createChangeDiff(
			current as Record<string, unknown>,
			updated as Record<string, unknown>
		),
	});

	logger.info({ moduleId, updatedBy: user?.id }, "Module updated");

	return c.json({ success: true, data: updated });
});

/**
 * DELETE /admin/modules/:id — Soft delete a module
 * Requires: content:write permission
 */
adminModuleRoutes.delete("/:id", requirePermission("content:write"), async (c) => {
	const user = c.get("user");
	const moduleId = c.req.param("id");

	const idResult = UUIDSchema.safeParse(moduleId);
	if (!idResult.success) {
		return c.json({ success: false, error: "Invalid module ID" }, 400);
	}

	// Get current state for audit
	const [current] = await db.select().from(module).where(eq(module.id, moduleId)).limit(1);

	if (!current) {
		return c.json({ success: false, error: "Module not found" }, 404);
	}

	// Soft delete - set active to false
	const [_updated] = await db
		.update(module)
		.set({ active: false, updatedAt: new Date() })
		.where(eq(module.id, moduleId))
		.returning();

	// Also deactivate linked exercises
	const deactivatedExercises = await db
		.update(exercise)
		.set({ active: false, updatedAt: new Date() })
		.where(eq(exercise.moduleId, moduleId))
		.returning({ id: exercise.id });

	await logAuditEntry(c, {
		action: "module:delete",
		resourceType: "module",
		resourceId: moduleId,
		changes: {
			before: { active: current.active },
			after: { active: false, deactivatedExercises: deactivatedExercises.length },
		},
	});

	logger.info(
		{ moduleId, exercisesDeactivated: deactivatedExercises.length, deletedBy: user?.id },
		"Module soft deleted"
	);

	return c.json({
		success: true,
		message: "Module deleted",
		deactivatedExercises: deactivatedExercises.length,
	});
});

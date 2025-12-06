/**
 * Admin Exercise Management Routes
 *
 * GET /admin/exercises — list exercises with all fields (admin)
 * GET /admin/exercises/:id — get single exercise with all fields
 * POST /admin/exercises — create exercise
 * PATCH /admin/exercises/:id — update exercise
 * DELETE /admin/exercises/:id — soft delete exercise
 * POST /admin/exercises/:id/publish — publish exercise
 * POST /admin/exercises/:id/duplicate — duplicate an exercise
 * GET /admin/exercises/:id/stats — get exercise performance stats
 * POST /admin/exercises/batch — bulk operations on exercises
 */

import { and, avg, count, eq, inArray, sql } from "drizzle-orm";
import { Hono } from "hono";
import { z } from "zod";
import { db } from "../../db";
import { exercise, exerciseAttempt, exerciseFeedback, module } from "../../db/schema";
import type { AuthVariables } from "../../lib/auth/middleware";
import {
	ConfirmationTokenSchema,
	generateConfirmationRequest,
	validateConfirmationToken,
} from "../../lib/confirmation-token";
import { logger } from "../../lib/logger";
import {
	CreateExerciseSchema,
	UpdateExerciseSchema,
	UUIDSchema,
} from "../../lib/validations/admin";
import type { ExerciseType } from "../../lib/validations/content";
import { getContentSchemaForType } from "../../lib/validations/exercise-content";
import { createChangeDiff, logAuditEntry } from "../../middleware/audit-log";
import { requirePermission } from "../../middleware/auth-guards";

export const adminExerciseRoutes = new Hono<{ Variables: AuthVariables }>();

/** Query parameters for listing exercises */
const ListExercisesQuerySchema = z.object({
	page: z.coerce.number().int().min(1).default(1),
	limit: z.coerce.number().int().min(1).max(100).default(20),
	moduleId: z.string().uuid().optional(),
	type: z.string().optional(),
	difficulty: z.string().optional(),
	includeInactive: z.coerce.boolean().default(true), // Admin sees all by default
});

/**
 * GET /admin/exercises — List exercises with all fields (admin view)
 * Requires: content:read permission
 */
adminExerciseRoutes.get("/", requirePermission("content:read"), async (c) => {
	const parseResult = ListExercisesQuerySchema.safeParse(c.req.query());

	if (!parseResult.success) {
		return c.json({ success: false, error: parseResult.error.flatten() }, 400);
	}

	const { page, limit, moduleId, type, difficulty, includeInactive } = parseResult.data;
	const offset = (page - 1) * limit;

	// Build where conditions
	const conditions = [];

	// Only filter active if not including inactive
	if (!includeInactive) {
		conditions.push(eq(exercise.active, true));
	}

	// Filter by module
	if (moduleId) {
		conditions.push(eq(exercise.moduleId, moduleId));
	}

	if (type) {
		// Type assertion needed for enum column comparison
		conditions.push(
			eq(exercise.exerciseType, type as (typeof exercise.exerciseType.enumValues)[number])
		);
	}

	if (difficulty) {
		// Type assertion needed for enum column comparison
		conditions.push(
			eq(exercise.difficulty, difficulty as (typeof exercise.difficulty.enumValues)[number])
		);
	}

	// Get total count
	const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
	const [countResult] = await db.select({ count: count() }).from(exercise).where(whereClause);

	const totalCount = countResult?.count ?? 0;

	// Get exercises with all fields for admin
	const exercises = await db
		.select({
			// Core identifiers
			id: exercise.id,
			moduleId: exercise.moduleId,
			title: exercise.title,
			slug: exercise.slug,
			// Content
			description: exercise.description,
			instructions: exercise.instructions,
			instructionsShort: exercise.instructionsShort,
			exerciseType: exercise.exerciseType,
			content: exercise.content,
			// Difficulty/scoring
			level: exercise.level,
			difficulty: exercise.difficulty,
			difficultyScore: exercise.difficultyScore,
			estimatedDurationSeconds: exercise.estimatedDurationSeconds,
			points: exercise.points,
			scoringType: exercise.scoringType,
			scoringRubric: exercise.scoringRubric,
			// AI evaluation
			aiEvaluationEnabled: exercise.aiEvaluationEnabled,
			aiEvaluationPrompt: exercise.aiEvaluationPrompt,
			aiTemplateId: exercise.aiTemplateId,
			// Metadata
			tags: exercise.tags,
			biasTypes: exercise.biasTypes,
			sidebarTips: exercise.sidebarTips,
			glossaryTerms: exercise.glossaryTerms,
			// Extended mode
			hasExtendedMode: exercise.hasExtendedMode,
			extendedContent: exercise.extendedContent,
			isIntegrationExercise: exercise.isIntegrationExercise,
			requiredModules: exercise.requiredModules,
			// Stats
			completionCount: exercise.completionCount,
			averageScore: exercise.averageScore,
			// Status
			active: exercise.active,
			publishedAt: exercise.publishedAt,
			createdAt: exercise.createdAt,
			updatedAt: exercise.updatedAt,
			// Module info
			moduleName: module.name,
			moduleSlug: module.slug,
		})
		.from(exercise)
		.innerJoin(module, eq(exercise.moduleId, module.id))
		.where(whereClause)
		.orderBy(module.displayOrder, exercise.level, exercise.difficultyScore)
		.limit(limit)
		.offset(offset);

	return c.json({
		success: true,
		exercises,
		pagination: {
			page,
			limit,
			total: totalCount,
			totalPages: Math.ceil(totalCount / limit),
		},
	});
});

/**
 * GET /admin/exercises/:id — Get a single exercise with all fields
 * Requires: content:read permission
 */
adminExerciseRoutes.get("/:id", requirePermission("content:read"), async (c) => {
	const exerciseId = c.req.param("id");

	const idResult = UUIDSchema.safeParse(exerciseId);
	if (!idResult.success) {
		return c.json({ success: false, error: "Invalid exercise ID" }, 400);
	}

	// Get exercise with module info
	const [exerciseData] = await db
		.select({
			// Core identifiers
			id: exercise.id,
			moduleId: exercise.moduleId,
			title: exercise.title,
			slug: exercise.slug,
			// Content
			description: exercise.description,
			instructions: exercise.instructions,
			instructionsShort: exercise.instructionsShort,
			exerciseType: exercise.exerciseType,
			content: exercise.content,
			// Difficulty/scoring
			level: exercise.level,
			difficulty: exercise.difficulty,
			difficultyScore: exercise.difficultyScore,
			estimatedDurationSeconds: exercise.estimatedDurationSeconds,
			points: exercise.points,
			scoringType: exercise.scoringType,
			scoringRubric: exercise.scoringRubric,
			// AI evaluation
			aiEvaluationEnabled: exercise.aiEvaluationEnabled,
			aiEvaluationPrompt: exercise.aiEvaluationPrompt,
			aiTemplateId: exercise.aiTemplateId,
			// Metadata
			tags: exercise.tags,
			biasTypes: exercise.biasTypes,
			sidebarTips: exercise.sidebarTips,
			glossaryTerms: exercise.glossaryTerms,
			// Extended mode
			hasExtendedMode: exercise.hasExtendedMode,
			extendedContent: exercise.extendedContent,
			isIntegrationExercise: exercise.isIntegrationExercise,
			requiredModules: exercise.requiredModules,
			// Stats
			completionCount: exercise.completionCount,
			averageScore: exercise.averageScore,
			// Status
			active: exercise.active,
			publishedAt: exercise.publishedAt,
			createdAt: exercise.createdAt,
			updatedAt: exercise.updatedAt,
			// Module info
			moduleName: module.name,
			moduleSlug: module.slug,
		})
		.from(exercise)
		.innerJoin(module, eq(exercise.moduleId, module.id))
		.where(eq(exercise.id, exerciseId))
		.limit(1);

	if (!exerciseData) {
		return c.json({ success: false, error: "Exercise not found" }, 404);
	}

	return c.json({ success: true, data: exerciseData });
});

/**
 * POST /admin/exercises — Create a new exercise
 * Requires: content:write permission
 */
adminExerciseRoutes.post("/", requirePermission("content:write"), async (c) => {
	const user = c.get("user");
	const body = await c.req.json();

	const parsed = CreateExerciseSchema.safeParse(body);
	if (!parsed.success) {
		return c.json({ success: false, error: parsed.error.flatten() }, 400);
	}

	const data = parsed.data;

	// Check if slug already exists in this module
	const existing = await db
		.select({ id: exercise.id })
		.from(exercise)
		.where(and(eq(exercise.moduleId, data.moduleId), eq(exercise.slug, data.slug)))
		.limit(1);

	if (existing.length > 0) {
		return c.json(
			{ success: false, error: "Exercise with this slug already exists in the module" },
			409
		);
	}

	const [created] = await db
		.insert(exercise)
		.values({
			moduleId: data.moduleId,
			title: data.title,
			slug: data.slug,
			description: data.description,
			instructions: data.instructions,
			instructionsShort: data.instructionsShort,
			exerciseType: data.exerciseType,
			content: data.content,
			level: data.level,
			difficultyScore: data.difficultyScore,
			difficulty: data.difficulty,
			estimatedDurationSeconds: data.estimatedDurationSeconds,
			points: data.points,
			scoringType: data.scoringType,
			scoringRubric: data.scoringRubric,
			aiEvaluationEnabled: data.aiEvaluationEnabled,
			aiEvaluationPrompt: data.aiEvaluationPrompt,
			aiTemplateId: data.aiTemplateId ?? null,
			tags: data.tags,
			biasTypes: data.biasTypes,
			sidebarTips: data.sidebarTips,
			glossaryTerms: data.glossaryTerms,
			hasExtendedMode: data.hasExtendedMode,
			extendedContent: data.extendedContent,
			isIntegrationExercise: data.isIntegrationExercise,
			requiredModules: data.requiredModules,
			active: true,
		})
		.returning();

	await logAuditEntry(c, {
		action: "exercise:create",
		resourceType: "exercise",
		resourceId: created?.id,
		changes: { after: data as Record<string, unknown> },
	});

	logger.info({ exerciseId: created?.id, createdBy: user?.id }, "Exercise created");

	return c.json({ success: true, data: created }, 201);
});

/**
 * PATCH /admin/exercises/:id — Update an exercise
 * Requires: content:write permission
 */
adminExerciseRoutes.patch("/:id", requirePermission("content:write"), async (c) => {
	const user = c.get("user");
	const exerciseId = c.req.param("id");

	const idResult = UUIDSchema.safeParse(exerciseId);
	if (!idResult.success) {
		return c.json({ success: false, error: "Invalid exercise ID" }, 400);
	}

	const body = await c.req.json();
	const parsed = UpdateExerciseSchema.safeParse(body);
	if (!parsed.success) {
		return c.json({ success: false, error: parsed.error.flatten() }, 400);
	}

	// Get current state for audit
	const [current] = await db.select().from(exercise).where(eq(exercise.id, exerciseId)).limit(1);

	if (!current) {
		return c.json({ success: false, error: "Exercise not found" }, 404);
	}

	const data = parsed.data;

	// Validate content against the exercise's type if content is being updated
	if (data.content !== undefined) {
		const contentSchema = getContentSchemaForType(current.exerciseType as ExerciseType);
		const contentResult = contentSchema.safeParse(data.content);
		if (!contentResult.success) {
			return c.json(
				{
					success: false,
					error: {
						message: "Invalid content for exercise type",
						details: contentResult.error.flatten(),
					},
				},
				400
			);
		}
	}

	// Check slug uniqueness if changing
	if (data.slug && data.slug !== current.slug) {
		const moduleId = data.moduleId || current.moduleId;
		const existing = await db
			.select({ id: exercise.id })
			.from(exercise)
			.where(and(eq(exercise.moduleId, moduleId), eq(exercise.slug, data.slug)))
			.limit(1);

		if (existing.length > 0) {
			return c.json(
				{ success: false, error: "Exercise with this slug already exists in the module" },
				409
			);
		}
	}

	const [updated] = await db
		.update(exercise)
		.set({
			...data,
			updatedAt: new Date(),
		})
		.where(eq(exercise.id, exerciseId))
		.returning();

	await logAuditEntry(c, {
		action: "exercise:update",
		resourceType: "exercise",
		resourceId: exerciseId,
		changes: createChangeDiff(
			current as Record<string, unknown>,
			updated as Record<string, unknown>
		),
	});

	logger.info({ exerciseId, updatedBy: user?.id }, "Exercise updated");

	return c.json({ success: true, data: updated });
});

/**
 * DELETE /admin/exercises/:id — Soft delete an exercise
 *
 * Two-step confirmation:
 * - Without confirmationToken: Returns token + impact summary
 * - With confirmationToken: Executes the deletion
 *
 * Query params:
 * - permanent=true: Hard delete (requires separate confirmation)
 *
 * Requires: content:delete permission
 */
adminExerciseRoutes.delete("/:id", requirePermission("content:delete"), async (c) => {
	const user = c.get("user");
	const exerciseId = c.req.param("id");
	const permanent = c.req.query("permanent") === "true";

	const idResult = UUIDSchema.safeParse(exerciseId);
	if (!idResult.success) {
		return c.json({ success: false, error: "Invalid exercise ID" }, 400);
	}

	// Get exercise
	const [current] = await db.select().from(exercise).where(eq(exercise.id, exerciseId)).limit(1);

	if (!current) {
		return c.json({ success: false, error: "Exercise not found" }, 404);
	}

	// Check for confirmation token
	const body = await c.req.json().catch(() => ({}));
	const tokenResult = ConfirmationTokenSchema.safeParse(body);

	if (!tokenResult.success) {
		// Step 1: Generate confirmation request
		const [attemptCount] = await db
			.select({ count: exerciseAttempt.id })
			.from(exerciseAttempt)
			.where(eq(exerciseAttempt.exerciseId, exerciseId));

		const [feedbackCount] = await db
			.select({ count: exerciseFeedback.id })
			.from(exerciseFeedback)
			.where(eq(exerciseFeedback.exerciseId, exerciseId));

		if (!user) {
			return c.json({ success: false, error: "Unauthorized" }, 401);
		}

		const operation = permanent ? "exercise:delete:permanent" : "exercise:delete";
		const confirmation = generateConfirmationRequest(operation, "exercise", exerciseId, user.id, {
			affectedRecords: 1,
			cascadeDeletes: [
				{ type: "exercise_attempts", count: attemptCount?.count ? 1 : 0 },
				{ type: "exercise_feedback", count: feedbackCount?.count ? 1 : 0 },
			],
			warning: permanent
				? "This action cannot be undone."
				: "Exercise can be restored within 90 days.",
		});

		return c.json({ success: false, confirmation }, 202);
	}

	// Step 2: Validate token and execute
	if (!user) {
		return c.json({ success: false, error: "Unauthorized" }, 401);
	}

	const operation = permanent ? "exercise:delete:permanent" : "exercise:delete";
	const validation = validateConfirmationToken(
		tokenResult.data.confirmationToken,
		operation,
		exerciseId,
		user.id
	);

	if (!validation.valid) {
		return c.json({ success: false, error: validation.error }, 400);
	}

	if (permanent) {
		// Hard delete
		await db.delete(exercise).where(eq(exercise.id, exerciseId));
	} else {
		// Soft delete
		await db
			.update(exercise)
			.set({ active: false, updatedAt: new Date() })
			.where(eq(exercise.id, exerciseId));
	}

	await logAuditEntry(c, {
		action: "exercise:delete",
		resourceType: "exercise",
		resourceId: exerciseId,
		changes: { before: current as Record<string, unknown> },
		metadata: { permanent },
	});

	logger.info({ exerciseId, deletedBy: user?.id, permanent }, "Exercise deleted");

	return c.json({
		success: true,
		message: permanent ? "Exercise permanently deleted" : "Exercise deleted",
	});
});

/**
 * POST /admin/exercises/:id/publish — Publish an exercise
 * Requires: content:write permission
 */
adminExerciseRoutes.post("/:id/publish", requirePermission("content:write"), async (c) => {
	const user = c.get("user");
	const exerciseId = c.req.param("id");

	const idResult = UUIDSchema.safeParse(exerciseId);
	if (!idResult.success) {
		return c.json({ success: false, error: "Invalid exercise ID" }, 400);
	}

	const [current] = await db.select().from(exercise).where(eq(exercise.id, exerciseId)).limit(1);

	if (!current) {
		return c.json({ success: false, error: "Exercise not found" }, 404);
	}

	if (current.publishedAt) {
		return c.json({ success: false, error: "Exercise is already published" }, 409);
	}

	const [updated] = await db
		.update(exercise)
		.set({
			publishedAt: new Date(),
			active: true,
			updatedAt: new Date(),
		})
		.where(eq(exercise.id, exerciseId))
		.returning();

	await logAuditEntry(c, {
		action: "exercise:publish",
		resourceType: "exercise",
		resourceId: exerciseId,
		changes: {
			before: { publishedAt: null, active: current.active },
			after: { publishedAt: updated?.publishedAt, active: true },
		},
	});

	logger.info({ exerciseId, publishedBy: user?.id }, "Exercise published");

	return c.json({ success: true, data: updated });
});

/**
 * POST /admin/exercises/:id/duplicate — Duplicate an exercise
 * Creates a copy with "(Copy)" suffix in the title and generates a new slug
 * Requires: content:write permission
 */
adminExerciseRoutes.post("/:id/duplicate", requirePermission("content:write"), async (c) => {
	const user = c.get("user");
	const exerciseId = c.req.param("id");

	const idResult = UUIDSchema.safeParse(exerciseId);
	if (!idResult.success) {
		return c.json({ success: false, error: "Invalid exercise ID" }, 400);
	}

	const [original] = await db.select().from(exercise).where(eq(exercise.id, exerciseId)).limit(1);

	if (!original) {
		return c.json({ success: false, error: "Exercise not found" }, 404);
	}

	// Generate unique slug
	const baseSlug = `${original.slug}-copy`;
	let newSlug = baseSlug;
	let counter = 1;

	// Check for existing slugs and increment counter if needed
	while (true) {
		const existing = await db
			.select({ id: exercise.id })
			.from(exercise)
			.where(and(eq(exercise.moduleId, original.moduleId), eq(exercise.slug, newSlug)))
			.limit(1);

		if (existing.length === 0) break;

		counter++;
		newSlug = `${baseSlug}-${counter}`;
	}

	const [duplicated] = await db
		.insert(exercise)
		.values({
			moduleId: original.moduleId,
			title: `${original.title} (Copy)`,
			slug: newSlug,
			description: original.description,
			instructions: original.instructions,
			instructionsShort: original.instructionsShort,
			exerciseType: original.exerciseType,
			content: original.content,
			level: original.level,
			difficultyScore: original.difficultyScore,
			difficulty: original.difficulty,
			estimatedDurationSeconds: original.estimatedDurationSeconds,
			points: original.points,
			scoringType: original.scoringType,
			scoringRubric: original.scoringRubric,
			aiEvaluationEnabled: original.aiEvaluationEnabled,
			aiEvaluationPrompt: original.aiEvaluationPrompt,
			aiTemplateId: original.aiTemplateId,
			tags: original.tags,
			biasTypes: original.biasTypes,
			sidebarTips: original.sidebarTips,
			glossaryTerms: original.glossaryTerms,
			hasExtendedMode: original.hasExtendedMode,
			extendedContent: original.extendedContent,
			isIntegrationExercise: original.isIntegrationExercise,
			requiredModules: original.requiredModules,
			active: false, // Duplicates start as inactive
			publishedAt: null, // Not published
			completionCount: 0, // Reset stats
			averageScore: null,
		})
		.returning();

	await logAuditEntry(c, {
		action: "exercise:duplicate",
		resourceType: "exercise",
		resourceId: duplicated?.id,
		changes: {
			after: { ...duplicated, originalId: exerciseId } as Record<string, unknown>,
		},
	});

	logger.info(
		{ originalId: exerciseId, duplicatedId: duplicated?.id, duplicatedBy: user?.id },
		"Exercise duplicated"
	);

	return c.json({ success: true, data: duplicated }, 201);
});

/**
 * GET /admin/exercises/:id/stats — Get exercise performance statistics
 * Returns completion metrics, score distribution, and time analytics
 * Requires: content:read permission
 */
adminExerciseRoutes.get("/:id/stats", requirePermission("content:read"), async (c) => {
	const exerciseId = c.req.param("id");

	const idResult = UUIDSchema.safeParse(exerciseId);
	if (!idResult.success) {
		return c.json({ success: false, error: "Invalid exercise ID" }, 400);
	}

	const [current] = await db.select().from(exercise).where(eq(exercise.id, exerciseId)).limit(1);

	if (!current) {
		return c.json({ success: false, error: "Exercise not found" }, 404);
	}

	// Get attempt statistics
	const attemptStats = await db
		.select({
			totalAttempts: count(),
			avgScore: avg(exerciseAttempt.score),
			avgDuration: avg(exerciseAttempt.durationSeconds),
			completedCount: count(sql`CASE WHEN ${exerciseAttempt.completedAt} IS NOT NULL THEN 1 END`),
		})
		.from(exerciseAttempt)
		.where(eq(exerciseAttempt.exerciseId, exerciseId));

	// Get score distribution
	const scoreDistribution = await db
		.select({
			range: sql<string>`
				CASE
					WHEN ${exerciseAttempt.score} >= 90 THEN '90-100'
					WHEN ${exerciseAttempt.score} >= 80 THEN '80-89'
					WHEN ${exerciseAttempt.score} >= 70 THEN '70-79'
					WHEN ${exerciseAttempt.score} >= 60 THEN '60-69'
					WHEN ${exerciseAttempt.score} >= 50 THEN '50-59'
					ELSE '0-49'
				END
			`,
			count: count(),
		})
		.from(exerciseAttempt)
		.where(
			and(eq(exerciseAttempt.exerciseId, exerciseId), sql`${exerciseAttempt.score} IS NOT NULL`)
		)
		.groupBy(sql`1`)
		.orderBy(sql`1 DESC`);

	// Get feedback summary
	const feedbackStats = await db
		.select({
			totalFeedback: count(),
			avgRating: avg(exerciseFeedback.rating),
		})
		.from(exerciseFeedback)
		.where(eq(exerciseFeedback.exerciseId, exerciseId));

	// Recent attempts (last 10)
	const recentAttempts = await db
		.select({
			id: exerciseAttempt.id,
			userId: exerciseAttempt.userId,
			score: exerciseAttempt.score,
			durationSeconds: exerciseAttempt.durationSeconds,
			completedAt: exerciseAttempt.completedAt,
			createdAt: exerciseAttempt.createdAt,
		})
		.from(exerciseAttempt)
		.where(eq(exerciseAttempt.exerciseId, exerciseId))
		.orderBy(sql`${exerciseAttempt.createdAt} DESC`)
		.limit(10);

	const stats = attemptStats[0];
	const feedback = feedbackStats[0];

	return c.json({
		success: true,
		data: {
			exerciseId,
			title: current.title,
			overview: {
				totalAttempts: Number(stats?.totalAttempts ?? 0),
				completedCount: Number(stats?.completedCount ?? 0),
				completionRate:
					stats?.totalAttempts && Number(stats.totalAttempts) > 0
						? Math.round((Number(stats.completedCount ?? 0) / Number(stats.totalAttempts)) * 100)
						: 0,
				averageScore: stats?.avgScore ? Math.round(Number(stats.avgScore) * 10) / 10 : null,
				averageDurationSeconds: stats?.avgDuration ? Math.round(Number(stats.avgDuration)) : null,
			},
			scoreDistribution: scoreDistribution.map((d) => ({
				range: d.range,
				count: Number(d.count),
			})),
			feedback: {
				totalFeedback: Number(feedback?.totalFeedback ?? 0),
				averageRating: feedback?.avgRating
					? Math.round(Number(feedback.avgRating) * 10) / 10
					: null,
			},
			recentAttempts,
		},
	});
});

/** Schema for batch operations */
const BatchExercisesSchema = z.object({
	exerciseIds: z.array(z.string().uuid()).min(1).max(100),
	operation: z.enum(["delete", "activate", "deactivate", "move"]),
	targetModuleId: z.string().uuid().optional(), // Required for "move" operation
});

/**
 * POST /admin/exercises/batch — Bulk operations on exercises
 * Operations: delete, activate, deactivate, move
 * Requires: content:write permission (content:delete for delete operation)
 */
adminExerciseRoutes.post("/batch", requirePermission("content:write"), async (c) => {
	const user = c.get("user");
	const body = await c.req.json();

	const parsed = BatchExercisesSchema.safeParse(body);
	if (!parsed.success) {
		return c.json({ success: false, error: parsed.error.flatten() }, 400);
	}

	const { exerciseIds, operation, targetModuleId } = parsed.data;

	// Validate move operation has target module
	if (operation === "move" && !targetModuleId) {
		return c.json({ success: false, error: "targetModuleId is required for move operation" }, 400);
	}

	// Verify target module exists for move operation
	if (operation === "move" && targetModuleId) {
		const [targetModule] = await db
			.select({ id: module.id })
			.from(module)
			.where(eq(module.id, targetModuleId))
			.limit(1);

		if (!targetModule) {
			return c.json({ success: false, error: "Target module not found" }, 404);
		}
	}

	// Check all exercises exist
	const existingExercises = await db
		.select({ id: exercise.id })
		.from(exercise)
		.where(inArray(exercise.id, exerciseIds));

	if (existingExercises.length !== exerciseIds.length) {
		const foundIds = new Set(existingExercises.map((e) => e.id));
		const missingIds = exerciseIds.filter((id) => !foundIds.has(id));
		return c.json({ success: false, error: `Exercises not found: ${missingIds.join(", ")}` }, 404);
	}

	let affectedCount = 0;

	switch (operation) {
		case "delete":
			// Soft delete
			await db
				.update(exercise)
				.set({ active: false, updatedAt: new Date() })
				.where(inArray(exercise.id, exerciseIds));
			affectedCount = exerciseIds.length;
			break;

		case "activate":
			await db
				.update(exercise)
				.set({ active: true, updatedAt: new Date() })
				.where(inArray(exercise.id, exerciseIds));
			affectedCount = exerciseIds.length;
			break;

		case "deactivate":
			await db
				.update(exercise)
				.set({ active: false, updatedAt: new Date() })
				.where(inArray(exercise.id, exerciseIds));
			affectedCount = exerciseIds.length;
			break;

		case "move":
			if (targetModuleId) {
				await db
					.update(exercise)
					.set({ moduleId: targetModuleId, updatedAt: new Date() })
					.where(inArray(exercise.id, exerciseIds));
				affectedCount = exerciseIds.length;
			}
			break;
	}

	await logAuditEntry(c, {
		action: `exercise:batch:${operation}`,
		resourceType: "exercise",
		resourceId: exerciseIds.join(","),
		changes: {
			after: {
				operation,
				exerciseIds,
				targetModuleId,
				affectedCount,
			} as Record<string, unknown>,
		},
	});

	logger.info(
		{ operation, exerciseCount: exerciseIds.length, performedBy: user?.id },
		"Batch exercise operation completed"
	);

	return c.json({
		success: true,
		message: `${operation} operation completed`,
		affectedCount,
	});
});

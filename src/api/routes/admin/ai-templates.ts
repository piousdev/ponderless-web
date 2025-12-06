/**
 * Admin AI Templates Management Routes
 *
 * GET /admin/ai-templates — list templates with usage count
 * POST /admin/ai-templates — create template
 * PATCH /admin/ai-templates/:id — update template
 * DELETE /admin/ai-templates/:id — delete template (with confirmation)
 */

import { and, count, eq, isNull, sql } from "drizzle-orm";
import { Hono } from "hono";
import { z } from "zod";
import { db } from "../../db";
import { aiEvaluationTemplate, exercise } from "../../db/schema";
import type { AuthVariables } from "../../lib/auth/middleware";
import {
	ConfirmationTokenSchema,
	generateConfirmationRequest,
	validateConfirmationToken,
} from "../../lib/confirmation-token";
import { logger } from "../../lib/logger";
import { createChangeDiff, logAuditEntry } from "../../middleware/audit-log";
import { requirePermission } from "../../middleware/auth-guards";

export const adminAiTemplateRoutes = new Hono<{ Variables: AuthVariables }>();

// =============================================================================
// Validation Schemas
// =============================================================================

/** Valid exercise types for templates */
const ExerciseTypeEnum = z.enum([
	"multiple_choice",
	"open_ended",
	"scenario",
	"ranking",
	"matching",
	"reflection",
	"timed_decision",
	"guided_analysis",
	"causal_analysis",
]);

/** Valid answer classifications */
const AnswerClassificationEnum = z.enum([
	"brief",
	"detailed",
	"uncertain",
	"human_error",
	"systemic",
	"assumption_based",
]);

/** Classification rules schema */
const ClassificationRulesSchema = z
	.object({
		enabledClassifications: z.array(AnswerClassificationEnum).optional(),
		confidenceThresholds: z
			.object({
				clarificationThreshold: z.number().min(0).max(1).optional(),
				rootCauseThreshold: z.number().min(0).max(1).optional(),
				probingThreshold: z.number().min(0).max(1).optional(),
			})
			.optional(),
	})
	.optional()
	.nullable();

/** Step configuration schema */
const StepConfigSchema = z
	.object({
		minSteps: z.number().int().min(1).max(10).optional(),
		earlyTermination: z
			.object({
				rootCauseConfidence: z.number().min(0).max(1).optional(),
				allowUserInitiated: z.boolean().optional(),
				detectCircularReasoning: z.boolean().optional(),
			})
			.optional(),
	})
	.optional()
	.nullable();

/** Query parameters for listing templates */
const ListTemplatesQuerySchema = z.object({
	page: z.coerce.number().int().min(1).default(1),
	limit: z.coerce.number().int().min(1).max(100).default(50),
	exerciseType: ExerciseTypeEnum.optional(),
	includeInactive: z.coerce.boolean().default(false),
});

/** Schema for creating a new template */
const CreateTemplateSchema = z.object({
	name: z.string().min(1).max(100),
	description: z.string().max(1000).optional().nullable(),
	exerciseType: ExerciseTypeEnum.optional().nullable(),
	questionSystemPrompt: z.string().max(10000).optional().nullable(),
	questionUserPromptTemplate: z.string().max(5000).optional().nullable(),
	evaluationSystemPrompt: z.string().max(10000).optional().nullable(),
	summarySystemPrompt: z.string().max(10000).optional().nullable(),
	model: z.string().max(50).default("gpt-4o-mini"),
	temperature: z.coerce.number().min(0).max(1).default(0.3),
	maxTokensQuestion: z.coerce.number().int().min(100).max(4000).default(500),
	maxTokensEvaluation: z.coerce.number().int().min(100).max(8000).default(1000),
	maxSteps: z.coerce.number().int().min(1).max(10).default(7),
	isDefault: z.boolean().default(false),
	classificationRules: ClassificationRulesSchema,
	stepConfig: StepConfigSchema,
});

/** Schema for updating a template */
const UpdateTemplateSchema = CreateTemplateSchema.partial();

/** UUID validation */
const UUIDSchema = z.string().uuid();

// =============================================================================
// Routes
// =============================================================================

/**
 * GET /admin/ai-templates — List all templates with usage count
 * Requires: content:read permission
 */
adminAiTemplateRoutes.get("/", requirePermission("content:read"), async (c) => {
	const parseResult = ListTemplatesQuerySchema.safeParse(c.req.query());

	if (!parseResult.success) {
		return c.json({ success: false, error: parseResult.error.flatten() }, 400);
	}

	const { page, limit, exerciseType, includeInactive } = parseResult.data;
	const offset = (page - 1) * limit;

	// Build where conditions
	const conditions = [];

	if (!includeInactive) {
		conditions.push(eq(aiEvaluationTemplate.active, true));
	}

	if (exerciseType) {
		conditions.push(eq(aiEvaluationTemplate.exerciseType, exerciseType));
	}

	const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

	// Get total count
	const [countResult] = await db
		.select({ count: count() })
		.from(aiEvaluationTemplate)
		.where(whereClause);

	const totalCount = countResult?.count ?? 0;

	// Get templates with usage count
	const templates = await db
		.select({
			id: aiEvaluationTemplate.id,
			name: aiEvaluationTemplate.name,
			description: aiEvaluationTemplate.description,
			exerciseType: aiEvaluationTemplate.exerciseType,
			questionSystemPrompt: aiEvaluationTemplate.questionSystemPrompt,
			questionUserPromptTemplate: aiEvaluationTemplate.questionUserPromptTemplate,
			evaluationSystemPrompt: aiEvaluationTemplate.evaluationSystemPrompt,
			summarySystemPrompt: aiEvaluationTemplate.summarySystemPrompt,
			model: aiEvaluationTemplate.model,
			temperature: aiEvaluationTemplate.temperature,
			maxTokensQuestion: aiEvaluationTemplate.maxTokensQuestion,
			maxTokensEvaluation: aiEvaluationTemplate.maxTokensEvaluation,
			maxSteps: aiEvaluationTemplate.maxSteps,
			classificationRules: aiEvaluationTemplate.classificationRules,
			stepConfig: aiEvaluationTemplate.stepConfig,
			isDefault: aiEvaluationTemplate.isDefault,
			active: aiEvaluationTemplate.active,
			createdAt: aiEvaluationTemplate.createdAt,
			updatedAt: aiEvaluationTemplate.updatedAt,
			// Usage count via subquery
			usageCount: sql<number>`(
				SELECT COUNT(*) FROM ${exercise}
				WHERE ${exercise.aiTemplateId} = ${aiEvaluationTemplate.id}
			)`.as("usage_count"),
		})
		.from(aiEvaluationTemplate)
		.where(whereClause)
		.orderBy(aiEvaluationTemplate.exerciseType, aiEvaluationTemplate.name)
		.limit(limit)
		.offset(offset);

	return c.json({
		success: true,
		templates,
		pagination: {
			page,
			limit,
			total: totalCount,
			totalPages: Math.ceil(totalCount / limit),
		},
	});
});

/**
 * GET /admin/ai-templates/:id — Get a single template
 * Requires: content:read permission
 */
adminAiTemplateRoutes.get("/:id", requirePermission("content:read"), async (c) => {
	const templateId = c.req.param("id");

	const idResult = UUIDSchema.safeParse(templateId);
	if (!idResult.success) {
		return c.json({ success: false, error: "Invalid template ID" }, 400);
	}

	const [template] = await db
		.select({
			id: aiEvaluationTemplate.id,
			name: aiEvaluationTemplate.name,
			description: aiEvaluationTemplate.description,
			exerciseType: aiEvaluationTemplate.exerciseType,
			questionSystemPrompt: aiEvaluationTemplate.questionSystemPrompt,
			questionUserPromptTemplate: aiEvaluationTemplate.questionUserPromptTemplate,
			evaluationSystemPrompt: aiEvaluationTemplate.evaluationSystemPrompt,
			summarySystemPrompt: aiEvaluationTemplate.summarySystemPrompt,
			model: aiEvaluationTemplate.model,
			temperature: aiEvaluationTemplate.temperature,
			maxTokensQuestion: aiEvaluationTemplate.maxTokensQuestion,
			maxTokensEvaluation: aiEvaluationTemplate.maxTokensEvaluation,
			maxSteps: aiEvaluationTemplate.maxSteps,
			classificationRules: aiEvaluationTemplate.classificationRules,
			stepConfig: aiEvaluationTemplate.stepConfig,
			isDefault: aiEvaluationTemplate.isDefault,
			active: aiEvaluationTemplate.active,
			createdAt: aiEvaluationTemplate.createdAt,
			updatedAt: aiEvaluationTemplate.updatedAt,
			usageCount: sql<number>`(
				SELECT COUNT(*) FROM ${exercise}
				WHERE ${exercise.aiTemplateId} = ${aiEvaluationTemplate.id}
			)`.as("usage_count"),
		})
		.from(aiEvaluationTemplate)
		.where(eq(aiEvaluationTemplate.id, templateId))
		.limit(1);

	if (!template) {
		return c.json({ success: false, error: "Template not found" }, 404);
	}

	return c.json({ success: true, template });
});

/**
 * POST /admin/ai-templates — Create a new template
 * Requires: content:write permission
 */
adminAiTemplateRoutes.post("/", requirePermission("content:write"), async (c) => {
	const user = c.get("user");
	const body = await c.req.json();

	const parsed = CreateTemplateSchema.safeParse(body);
	if (!parsed.success) {
		return c.json({ success: false, error: parsed.error.flatten() }, 400);
	}

	const data = parsed.data;

	// If marking as default, unmark existing default for this exercise type
	if (data.isDefault && data.exerciseType) {
		await db
			.update(aiEvaluationTemplate)
			.set({ isDefault: false, updatedAt: new Date() })
			.where(
				and(
					eq(aiEvaluationTemplate.exerciseType, data.exerciseType),
					eq(aiEvaluationTemplate.isDefault, true)
				)
			);
	}

	// Handle generic default (exerciseType = null)
	if (data.isDefault && !data.exerciseType) {
		await db
			.update(aiEvaluationTemplate)
			.set({ isDefault: false, updatedAt: new Date() })
			.where(
				and(isNull(aiEvaluationTemplate.exerciseType), eq(aiEvaluationTemplate.isDefault, true))
			);
	}

	const [created] = await db
		.insert(aiEvaluationTemplate)
		.values({
			name: data.name,
			description: data.description,
			exerciseType: data.exerciseType,
			questionSystemPrompt: data.questionSystemPrompt,
			questionUserPromptTemplate: data.questionUserPromptTemplate,
			evaluationSystemPrompt: data.evaluationSystemPrompt,
			summarySystemPrompt: data.summarySystemPrompt,
			model: data.model,
			temperature: String(data.temperature),
			maxTokensQuestion: data.maxTokensQuestion,
			maxTokensEvaluation: data.maxTokensEvaluation,
			maxSteps: data.maxSteps,
			isDefault: data.isDefault,
			classificationRules: data.classificationRules,
			stepConfig: data.stepConfig,
		})
		.returning();

	await logAuditEntry(c, {
		action: "ai_template:create",
		resourceType: "ai_template",
		resourceId: created?.id,
		changes: { after: data as Record<string, unknown> },
	});

	logger.info({ templateId: created?.id, createdBy: user?.id }, "AI template created");

	return c.json({ success: true, data: created }, 201);
});

/**
 * PATCH /admin/ai-templates/:id — Update a template
 * Requires: content:write permission
 */
adminAiTemplateRoutes.patch("/:id", requirePermission("content:write"), async (c) => {
	const user = c.get("user");
	const templateId = c.req.param("id");

	const idResult = UUIDSchema.safeParse(templateId);
	if (!idResult.success) {
		return c.json({ success: false, error: "Invalid template ID" }, 400);
	}

	const body = await c.req.json();
	const parsed = UpdateTemplateSchema.safeParse(body);
	if (!parsed.success) {
		return c.json({ success: false, error: parsed.error.flatten() }, 400);
	}

	// Get current state for audit
	const [current] = await db
		.select()
		.from(aiEvaluationTemplate)
		.where(eq(aiEvaluationTemplate.id, templateId))
		.limit(1);

	if (!current) {
		return c.json({ success: false, error: "Template not found" }, 404);
	}

	const data = parsed.data;

	// Handle default flag changes
	const newExerciseType = data.exerciseType ?? current.exerciseType;
	const newIsDefault = data.isDefault ?? current.isDefault;

	if (newIsDefault && (data.isDefault !== undefined || data.exerciseType !== undefined)) {
		// Unmark existing default for this exercise type
		if (newExerciseType) {
			await db
				.update(aiEvaluationTemplate)
				.set({ isDefault: false, updatedAt: new Date() })
				.where(
					and(
						eq(aiEvaluationTemplate.exerciseType, newExerciseType),
						eq(aiEvaluationTemplate.isDefault, true),
						sql`${aiEvaluationTemplate.id} != ${templateId}`
					)
				);
		} else {
			// Generic default
			await db
				.update(aiEvaluationTemplate)
				.set({ isDefault: false, updatedAt: new Date() })
				.where(
					and(
						isNull(aiEvaluationTemplate.exerciseType),
						eq(aiEvaluationTemplate.isDefault, true),
						sql`${aiEvaluationTemplate.id} != ${templateId}`
					)
				);
		}
	}

	const updateData: Record<string, unknown> = {
		updatedAt: new Date(),
	};

	// Only include fields that were provided
	if (data.name !== undefined) updateData.name = data.name;
	if (data.description !== undefined) updateData.description = data.description;
	if (data.exerciseType !== undefined) updateData.exerciseType = data.exerciseType;
	if (data.questionSystemPrompt !== undefined)
		updateData.questionSystemPrompt = data.questionSystemPrompt;
	if (data.questionUserPromptTemplate !== undefined)
		updateData.questionUserPromptTemplate = data.questionUserPromptTemplate;
	if (data.evaluationSystemPrompt !== undefined)
		updateData.evaluationSystemPrompt = data.evaluationSystemPrompt;
	if (data.summarySystemPrompt !== undefined)
		updateData.summarySystemPrompt = data.summarySystemPrompt;
	if (data.model !== undefined) updateData.model = data.model;
	if (data.temperature !== undefined) updateData.temperature = String(data.temperature);
	if (data.maxTokensQuestion !== undefined) updateData.maxTokensQuestion = data.maxTokensQuestion;
	if (data.maxTokensEvaluation !== undefined)
		updateData.maxTokensEvaluation = data.maxTokensEvaluation;
	if (data.maxSteps !== undefined) updateData.maxSteps = data.maxSteps;
	if (data.isDefault !== undefined) updateData.isDefault = data.isDefault;
	if (data.classificationRules !== undefined)
		updateData.classificationRules = data.classificationRules;
	if (data.stepConfig !== undefined) updateData.stepConfig = data.stepConfig;

	const [updated] = await db
		.update(aiEvaluationTemplate)
		.set(updateData)
		.where(eq(aiEvaluationTemplate.id, templateId))
		.returning();

	await logAuditEntry(c, {
		action: "ai_template:update",
		resourceType: "ai_template",
		resourceId: templateId,
		changes: createChangeDiff(
			current as Record<string, unknown>,
			updated as Record<string, unknown>
		),
	});

	logger.info({ templateId, updatedBy: user?.id }, "AI template updated");

	return c.json({ success: true, data: updated });
});

/**
 * DELETE /admin/ai-templates/:id — Delete a template
 *
 * Two-step confirmation:
 * - Without confirmationToken: Returns token + impact summary
 * - With confirmationToken: Executes the deletion
 *
 * Linked exercises will have their ai_template_id set to null.
 * Requires: content:delete permission
 */
adminAiTemplateRoutes.delete("/:id", requirePermission("content:delete"), async (c) => {
	const user = c.get("user");
	const templateId = c.req.param("id");

	const idResult = UUIDSchema.safeParse(templateId);
	if (!idResult.success) {
		return c.json({ success: false, error: "Invalid template ID" }, 400);
	}

	// Get template
	const [current] = await db
		.select()
		.from(aiEvaluationTemplate)
		.where(eq(aiEvaluationTemplate.id, templateId))
		.limit(1);

	if (!current) {
		return c.json({ success: false, error: "Template not found" }, 404);
	}

	// Count linked exercises
	const [linkedCount] = await db
		.select({ count: count() })
		.from(exercise)
		.where(eq(exercise.aiTemplateId, templateId));

	const linkedExerciseCount = linkedCount?.count ?? 0;

	// Check for confirmation token
	const body = await c.req.json().catch(() => ({}));
	const tokenResult = ConfirmationTokenSchema.safeParse(body);

	if (!tokenResult.success) {
		// Step 1: Generate confirmation request
		if (!user) {
			return c.json({ success: false, error: "Unauthorized" }, 401);
		}

		const confirmation = generateConfirmationRequest(
			"ai_template:delete",
			"ai_template",
			templateId,
			user.id,
			{
				affectedRecords: 1,
				cascadeDeletes:
					linkedExerciseCount > 0
						? [{ type: "exercise_template_links", count: linkedExerciseCount }]
						: undefined,
				warning:
					linkedExerciseCount > 0
						? `${linkedExerciseCount} exercise(s) use this template. They will fall back to the default template.`
						: undefined,
			}
		);

		return c.json({ success: false, confirmation }, 202);
	}

	// Step 2: Validate token and execute
	if (!user) {
		return c.json({ success: false, error: "Unauthorized" }, 401);
	}

	const validation = validateConfirmationToken(
		tokenResult.data.confirmationToken,
		"ai_template:delete",
		templateId,
		user.id
	);

	if (!validation.valid) {
		return c.json({ success: false, error: validation.error }, 400);
	}

	// Nullify linked exercises
	if (linkedExerciseCount > 0) {
		await db
			.update(exercise)
			.set({ aiTemplateId: null, updatedAt: new Date() })
			.where(eq(exercise.aiTemplateId, templateId));

		logger.info(
			{ templateId, affectedExercises: linkedExerciseCount },
			"Unlinked exercises from deleted template"
		);
	}

	// Delete template
	await db.delete(aiEvaluationTemplate).where(eq(aiEvaluationTemplate.id, templateId));

	await logAuditEntry(c, {
		action: "ai_template:delete",
		resourceType: "ai_template",
		resourceId: templateId,
		changes: { before: current as Record<string, unknown> },
		metadata: { linkedExercisesCleared: linkedExerciseCount },
	});

	logger.info(
		{ templateId, deletedBy: user?.id, linkedExercisesCleared: linkedExerciseCount },
		"AI template deleted"
	);

	return c.json({
		success: true,
		message: "Template deleted",
		linkedExercisesCleared: linkedExerciseCount,
	});
});

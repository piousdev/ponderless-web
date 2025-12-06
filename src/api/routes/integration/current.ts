import { and, eq, sql } from "drizzle-orm";
import type { Context } from "hono";
import { db } from "../../db";
import { dailyAssignment, exercise, module, moduleProgress } from "../../db/schema";
import type { AuthVariables } from "../../lib/auth/middleware";
import type { BillingVariables } from "../../middleware/billing";

type IntegrationContext = Context<{ Variables: AuthVariables & BillingVariables }>;

/**
 * Get the start of the current week (Sunday).
 */
function getWeekStart(date: Date): string {
	const d = new Date(date);
	const day = d.getDay();
	d.setDate(d.getDate() - day); // Move to Sunday
	return d.toISOString().split("T")[0] as string;
}

/**
 * GET /api/integration/current - Get current week's integration exercise.
 * Integration exercises are available on Sundays and integrate skills from multiple modules.
 */
export async function getCurrentIntegration(c: IntegrationContext): Promise<Response> {
	const user = c.get("user");

	if (!user) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	const today = new Date();
	const weekStart = getWeekStart(today);

	// Check if there's already an integration assignment for this week
	const [existingAssignment] = await db
		.select({
			id: dailyAssignment.id,
			assignedDate: dailyAssignment.assignedDate,
			status: dailyAssignment.status,
			completedAt: dailyAssignment.completedAt,
			bestScore: dailyAssignment.bestScore,
			totalAttempts: dailyAssignment.totalAttempts,
			exerciseId: exercise.id,
			exerciseTitle: exercise.title,
			exerciseSlug: exercise.slug,
			exerciseDescription: exercise.description,
			exerciseInstructions: exercise.instructions,
			exerciseType: exercise.exerciseType,
			exerciseLevel: exercise.level,
			exerciseDifficulty: exercise.difficulty,
			exercisePoints: exercise.points,
			exerciseEstimatedDuration: exercise.estimatedDurationSeconds,
			exerciseRequiredModules: exercise.requiredModules,
			moduleId: module.id,
			moduleName: module.name,
			moduleSlug: module.slug,
		})
		.from(dailyAssignment)
		.innerJoin(exercise, eq(dailyAssignment.exerciseId, exercise.id))
		.innerJoin(module, eq(dailyAssignment.moduleId, module.id))
		.where(
			and(
				eq(dailyAssignment.userId, user.id),
				eq(dailyAssignment.assignmentType, "integration"),
				eq(dailyAssignment.assignedDate, weekStart)
			)
		)
		.limit(1);

	if (existingAssignment) {
		return c.json({
			success: true,
			weekStart,
			assignment: {
				id: existingAssignment.id,
				assignedDate: existingAssignment.assignedDate,
				status: existingAssignment.status,
				completedAt: existingAssignment.completedAt,
				bestScore: existingAssignment.bestScore,
				totalAttempts: existingAssignment.totalAttempts,
				exercise: {
					id: existingAssignment.exerciseId,
					title: existingAssignment.exerciseTitle,
					slug: existingAssignment.exerciseSlug,
					description: existingAssignment.exerciseDescription,
					instructions: existingAssignment.exerciseInstructions,
					exerciseType: existingAssignment.exerciseType,
					level: existingAssignment.exerciseLevel,
					difficulty: existingAssignment.exerciseDifficulty,
					points: existingAssignment.exercisePoints,
					estimatedDurationSeconds: existingAssignment.exerciseEstimatedDuration,
					requiredModules: existingAssignment.exerciseRequiredModules,
				},
				module: {
					id: existingAssignment.moduleId,
					name: existingAssignment.moduleName,
					slug: existingAssignment.moduleSlug,
				},
			},
		});
	}

	// Get user's completed modules to find eligible integration exercises
	const userProgress = await db
		.select({
			moduleId: moduleProgress.moduleId,
			currentLevel: moduleProgress.currentLevel,
			moduleSlug: module.slug,
		})
		.from(moduleProgress)
		.innerJoin(module, eq(moduleProgress.moduleId, module.id))
		.where(and(eq(moduleProgress.userId, user.id), sql`${moduleProgress.currentLevel} >= 3`));

	const completedModuleSlugs = userProgress.map((p) => p.moduleSlug);

	if (completedModuleSlugs.length < 2) {
		return c.json({
			success: true,
			weekStart,
			assignment: null,
			message: "Complete at least 2 modules to level 3+ to unlock integration exercises",
			eligibility: {
				met: false,
				completedModules: completedModuleSlugs.length,
				requiredModules: 2,
				currentProgress: userProgress.map((p) => ({
					moduleSlug: p.moduleSlug,
					level: p.currentLevel,
				})),
			},
		});
	}

	// Find an eligible integration exercise
	const eligibleExercises = await db
		.select({
			id: exercise.id,
			title: exercise.title,
			slug: exercise.slug,
			description: exercise.description,
			instructions: exercise.instructions,
			exerciseType: exercise.exerciseType,
			level: exercise.level,
			difficulty: exercise.difficulty,
			points: exercise.points,
			estimatedDurationSeconds: exercise.estimatedDurationSeconds,
			requiredModules: exercise.requiredModules,
			moduleId: module.id,
			moduleName: module.name,
			moduleSlug: module.slug,
		})
		.from(exercise)
		.innerJoin(module, eq(exercise.moduleId, module.id))
		.where(and(eq(exercise.active, true), eq(exercise.isIntegrationExercise, true)));

	// Filter exercises where user has completed all required modules
	const availableExercise = eligibleExercises.find((ex) => {
		const required = (ex.requiredModules as string[]) || [];
		return required.every((slug) => completedModuleSlugs.includes(slug));
	});

	if (!availableExercise) {
		return c.json({
			success: true,
			weekStart,
			assignment: null,
			message: "No integration exercises match your current progress",
			eligibility: {
				met: true,
				completedModules: completedModuleSlugs,
			},
		});
	}

	// Create the integration assignment
	const [newAssignment] = await db
		.insert(dailyAssignment)
		.values({
			userId: user.id,
			exerciseId: availableExercise.id,
			moduleId: availableExercise.moduleId,
			assignedDate: weekStart,
			assignmentType: "integration",
			status: "pending",
		})
		.returning({ id: dailyAssignment.id });

	return c.json({
		success: true,
		weekStart,
		generated: true,
		assignment: {
			id: newAssignment?.id,
			assignedDate: weekStart,
			status: "pending",
			completedAt: null,
			bestScore: null,
			totalAttempts: 0,
			exercise: {
				id: availableExercise.id,
				title: availableExercise.title,
				slug: availableExercise.slug,
				description: availableExercise.description,
				instructions: availableExercise.instructions,
				exerciseType: availableExercise.exerciseType,
				level: availableExercise.level,
				difficulty: availableExercise.difficulty,
				points: availableExercise.points,
				estimatedDurationSeconds: availableExercise.estimatedDurationSeconds,
				requiredModules: availableExercise.requiredModules,
			},
			module: {
				id: availableExercise.moduleId,
				name: availableExercise.moduleName,
				slug: availableExercise.moduleSlug,
			},
		},
	});
}

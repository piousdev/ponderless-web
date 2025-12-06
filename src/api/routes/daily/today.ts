import { and, eq, sql } from "drizzle-orm";
import type { Context } from "hono";
import { db } from "../../db";
import { dailyAssignment, exercise, module, moduleProgress } from "../../db/schema";
import type { AuthVariables } from "../../lib/auth/middleware";
import type { BillingVariables } from "../../middleware/billing";

type DailyContext = Context<{ Variables: AuthVariables & BillingVariables }>;

/**
 * GET /api/daily - Get today's daily assignment(s).
 * If no assignment exists for today, generates one automatically.
 */
export async function getTodayAssignment(c: DailyContext): Promise<Response> {
	const user = c.get("user");

	if (!user) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	const today = new Date().toISOString().split("T")[0] as string;

	// Get today's assignments with exercise and module info
	const assignments = await db
		.select({
			id: dailyAssignment.id,
			assignedDate: dailyAssignment.assignedDate,
			assignmentType: dailyAssignment.assignmentType,
			status: dailyAssignment.status,
			completedAt: dailyAssignment.completedAt,
			bestScore: dailyAssignment.bestScore,
			totalAttempts: dailyAssignment.totalAttempts,
			expiresAt: dailyAssignment.expiresAt,
			createdAt: dailyAssignment.createdAt,
			exerciseId: exercise.id,
			exerciseTitle: exercise.title,
			exerciseSlug: exercise.slug,
			exerciseDescription: exercise.description,
			exerciseType: exercise.exerciseType,
			exerciseLevel: exercise.level,
			exerciseDifficulty: exercise.difficulty,
			exercisePoints: exercise.points,
			exerciseEstimatedDuration: exercise.estimatedDurationSeconds,
			moduleId: module.id,
			moduleName: module.name,
			moduleSlug: module.slug,
			moduleIcon: module.icon,
			moduleColor: module.color,
		})
		.from(dailyAssignment)
		.innerJoin(exercise, eq(dailyAssignment.exerciseId, exercise.id))
		.innerJoin(module, eq(dailyAssignment.moduleId, module.id))
		.where(and(eq(dailyAssignment.userId, user.id), eq(dailyAssignment.assignedDate, today)))
		.orderBy(dailyAssignment.createdAt);

	// If no assignment exists for today, generate one
	if (assignments.length === 0) {
		const generated = await generateDailyAssignment(user.id, today);
		if (generated) {
			// Return the generated assignment
			return c.json({
				success: true,
				date: today,
				assignments: [generated],
				generated: true,
			});
		}

		return c.json({
			success: true,
			date: today,
			assignments: [],
			message: "No exercises available for assignment",
		});
	}

	// Transform to response format
	const transformedAssignments = assignments.map((a) => ({
		id: a.id,
		assignedDate: a.assignedDate,
		assignmentType: a.assignmentType,
		status: a.status,
		completedAt: a.completedAt,
		bestScore: a.bestScore,
		totalAttempts: a.totalAttempts,
		expiresAt: a.expiresAt,
		exercise: {
			id: a.exerciseId,
			title: a.exerciseTitle,
			slug: a.exerciseSlug,
			description: a.exerciseDescription,
			exerciseType: a.exerciseType,
			level: a.exerciseLevel,
			difficulty: a.exerciseDifficulty,
			points: a.exercisePoints,
			estimatedDurationSeconds: a.exerciseEstimatedDuration,
		},
		module: {
			id: a.moduleId,
			name: a.moduleName,
			slug: a.moduleSlug,
			icon: a.moduleIcon,
			color: a.moduleColor,
		},
	}));

	return c.json({
		success: true,
		date: today,
		assignments: transformedAssignments,
	});
}

/**
 * Generates a daily assignment for the user.
 * Simple algorithm: pick an exercise at user's current level from a module they're working on.
 */
async function generateDailyAssignment(
	userId: string,
	date: string
): Promise<{
	id: string;
	assignedDate: string;
	assignmentType: string;
	status: string;
	exercise: {
		id: string;
		title: string;
		slug: string;
		description: string | null;
		exerciseType: string;
		level: number;
		difficulty: string;
		points: number;
		estimatedDurationSeconds: number;
	};
	module: {
		id: string;
		name: string;
		slug: string;
		icon: string | null;
		color: string | null;
	};
} | null> {
	// Get user's module progress to find an appropriate level
	const progress = await db
		.select({
			moduleId: moduleProgress.moduleId,
			currentLevel: moduleProgress.currentLevel,
		})
		.from(moduleProgress)
		.where(eq(moduleProgress.userId, userId))
		.orderBy(sql`${moduleProgress.lastActivityAt} DESC NULLS LAST`)
		.limit(1);

	// Find an exercise for the user
	// Priority:
	// 1. If user has progress, use their current level in that module
	// 2. Otherwise, pick a level 1 exercise from any active module
	let targetLevel = 1;
	let targetModuleId: string | null = null;

	if (progress.length > 0 && progress[0]) {
		targetModuleId = progress[0].moduleId;
		targetLevel = progress[0].currentLevel;
	}

	// Build the query
	const conditions = [
		eq(exercise.active, true),
		eq(exercise.isIntegrationExercise, false),
		eq(exercise.level, targetLevel),
	];

	if (targetModuleId) {
		conditions.push(eq(exercise.moduleId, targetModuleId));
	}

	// Get an exercise that hasn't been assigned recently
	const [selectedExercise] = await db
		.select({
			exerciseId: exercise.id,
			exerciseTitle: exercise.title,
			exerciseSlug: exercise.slug,
			exerciseDescription: exercise.description,
			exerciseType: exercise.exerciseType,
			exerciseLevel: exercise.level,
			exerciseDifficulty: exercise.difficulty,
			exercisePoints: exercise.points,
			exerciseEstimatedDuration: exercise.estimatedDurationSeconds,
			moduleId: module.id,
			moduleName: module.name,
			moduleSlug: module.slug,
			moduleIcon: module.icon,
			moduleColor: module.color,
		})
		.from(exercise)
		.innerJoin(module, eq(exercise.moduleId, module.id))
		.where(and(...conditions, eq(module.active, true)))
		.orderBy(sql`RANDOM()`)
		.limit(1);

	if (!selectedExercise) {
		// Try without module constraint
		const [fallbackExercise] = await db
			.select({
				exerciseId: exercise.id,
				exerciseTitle: exercise.title,
				exerciseSlug: exercise.slug,
				exerciseDescription: exercise.description,
				exerciseType: exercise.exerciseType,
				exerciseLevel: exercise.level,
				exerciseDifficulty: exercise.difficulty,
				exercisePoints: exercise.points,
				exerciseEstimatedDuration: exercise.estimatedDurationSeconds,
				moduleId: module.id,
				moduleName: module.name,
				moduleSlug: module.slug,
				moduleIcon: module.icon,
				moduleColor: module.color,
			})
			.from(exercise)
			.innerJoin(module, eq(exercise.moduleId, module.id))
			.where(
				and(
					eq(exercise.active, true),
					eq(exercise.isIntegrationExercise, false),
					eq(module.active, true)
				)
			)
			.orderBy(exercise.level, sql`RANDOM()`)
			.limit(1);

		if (!fallbackExercise) {
			return null;
		}

		// Insert the assignment
		const [newAssignment] = await db
			.insert(dailyAssignment)
			.values({
				userId,
				exerciseId: fallbackExercise.exerciseId,
				moduleId: fallbackExercise.moduleId,
				assignedDate: date,
				assignmentType: "daily_featured",
				status: "pending",
				expiresAt: new Date(new Date(date).getTime() + 24 * 60 * 60 * 1000), // Expires at end of day
			})
			.returning({ id: dailyAssignment.id });

		return {
			id: newAssignment?.id ?? "",
			assignedDate: date,
			assignmentType: "daily_featured",
			status: "pending",
			exercise: {
				id: fallbackExercise.exerciseId,
				title: fallbackExercise.exerciseTitle,
				slug: fallbackExercise.exerciseSlug,
				description: fallbackExercise.exerciseDescription,
				exerciseType: fallbackExercise.exerciseType,
				level: fallbackExercise.exerciseLevel,
				difficulty: fallbackExercise.exerciseDifficulty,
				points: fallbackExercise.exercisePoints,
				estimatedDurationSeconds: fallbackExercise.exerciseEstimatedDuration,
			},
			module: {
				id: fallbackExercise.moduleId,
				name: fallbackExercise.moduleName,
				slug: fallbackExercise.moduleSlug,
				icon: fallbackExercise.moduleIcon,
				color: fallbackExercise.moduleColor,
			},
		};
	}

	// Insert the assignment
	const [newAssignment] = await db
		.insert(dailyAssignment)
		.values({
			userId,
			exerciseId: selectedExercise.exerciseId,
			moduleId: selectedExercise.moduleId,
			assignedDate: date,
			assignmentType: "daily_featured",
			status: "pending",
			expiresAt: new Date(new Date(date).getTime() + 24 * 60 * 60 * 1000),
		})
		.returning({ id: dailyAssignment.id });

	return {
		id: newAssignment?.id ?? "",
		assignedDate: date,
		assignmentType: "daily_featured",
		status: "pending",
		exercise: {
			id: selectedExercise.exerciseId,
			title: selectedExercise.exerciseTitle,
			slug: selectedExercise.exerciseSlug,
			description: selectedExercise.exerciseDescription,
			exerciseType: selectedExercise.exerciseType,
			level: selectedExercise.exerciseLevel,
			difficulty: selectedExercise.exerciseDifficulty,
			points: selectedExercise.exercisePoints,
			estimatedDurationSeconds: selectedExercise.exerciseEstimatedDuration,
		},
		module: {
			id: selectedExercise.moduleId,
			name: selectedExercise.moduleName,
			slug: selectedExercise.moduleSlug,
			icon: selectedExercise.moduleIcon,
			color: selectedExercise.moduleColor,
		},
	};
}

import { and, eq } from "drizzle-orm";
import type { Context } from "hono";
import { db } from "../../db";
import { dailyAssignment, exercise, module } from "../../db/schema";
import type { AuthVariables } from "../../lib/auth/middleware";
import { IntegrationWeekParamSchema } from "../../lib/validations/content";
import type { BillingVariables } from "../../middleware/billing";

type IntegrationContext = Context<{ Variables: AuthVariables & BillingVariables }>;

/**
 * GET /api/integration/week/:date - Get integration exercise for a specific week.
 * The date should be the start of the week (Sunday), but any date in the week will work.
 */
export async function getIntegrationByWeek(c: IntegrationContext): Promise<Response> {
	const user = c.get("user");

	if (!user) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	const parseResult = IntegrationWeekParamSchema.safeParse({ date: c.req.param("date") });

	if (!parseResult.success) {
		return c.json(
			{
				error: "Invalid date",
				details: parseResult.error.flatten().fieldErrors,
			},
			400
		);
	}

	const { date } = parseResult.data;

	// Normalize to week start (Sunday)
	const inputDate = new Date(date);
	const day = inputDate.getDay();
	inputDate.setDate(inputDate.getDate() - day);
	const weekStart = inputDate.toISOString().split("T")[0] as string;

	// Get the integration assignment for this week
	const [assignment] = await db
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

	if (!assignment) {
		return c.json({
			success: true,
			weekStart,
			assignment: null,
			message: "No integration exercise found for this week",
		});
	}

	return c.json({
		success: true,
		weekStart,
		assignment: {
			id: assignment.id,
			assignedDate: assignment.assignedDate,
			status: assignment.status,
			completedAt: assignment.completedAt,
			bestScore: assignment.bestScore,
			totalAttempts: assignment.totalAttempts,
			exercise: {
				id: assignment.exerciseId,
				title: assignment.exerciseTitle,
				slug: assignment.exerciseSlug,
				description: assignment.exerciseDescription,
				instructions: assignment.exerciseInstructions,
				exerciseType: assignment.exerciseType,
				level: assignment.exerciseLevel,
				difficulty: assignment.exerciseDifficulty,
				points: assignment.exercisePoints,
				estimatedDurationSeconds: assignment.exerciseEstimatedDuration,
				requiredModules: assignment.exerciseRequiredModules,
			},
			module: {
				id: assignment.moduleId,
				name: assignment.moduleName,
				slug: assignment.moduleSlug,
			},
		},
	});
}

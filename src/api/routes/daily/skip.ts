import { and, eq } from "drizzle-orm";
import type { Context } from "hono";
import { db } from "../../db";
import { dailyAssignment } from "../../db/schema";
import type { AuthVariables } from "../../lib/auth/middleware";
import { DailyIdParamSchema } from "../../lib/validations/content";
import type { BillingVariables } from "../../middleware/billing";

type DailyContext = Context<{ Variables: AuthVariables & BillingVariables }>;

/**
 * POST /api/daily/:id/skip - Skip a daily assignment.
 * Only pending assignments can be skipped.
 */
export async function skipAssignment(c: DailyContext): Promise<Response> {
	const user = c.get("user");

	if (!user) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	const parseResult = DailyIdParamSchema.safeParse({ id: c.req.param("id") });

	if (!parseResult.success) {
		return c.json(
			{
				error: "Invalid assignment ID",
				details: parseResult.error.flatten().fieldErrors,
			},
			400
		);
	}

	const { id } = parseResult.data;

	// Find the assignment
	const [assignment] = await db
		.select({
			id: dailyAssignment.id,
			userId: dailyAssignment.userId,
			status: dailyAssignment.status,
			assignedDate: dailyAssignment.assignedDate,
		})
		.from(dailyAssignment)
		.where(eq(dailyAssignment.id, id))
		.limit(1);

	if (!assignment) {
		return c.json({ error: "Assignment not found" }, 404);
	}

	// Verify ownership
	if (assignment.userId !== user.id) {
		return c.json({ error: "Forbidden" }, 403);
	}

	// Can only skip pending assignments
	if (assignment.status !== "pending") {
		return c.json(
			{
				error: "Cannot skip assignment",
				message: `Assignment is already ${assignment.status}`,
			},
			400
		);
	}

	// Update the status to skipped
	const [updated] = await db
		.update(dailyAssignment)
		.set({
			status: "skipped",
		})
		.where(and(eq(dailyAssignment.id, id), eq(dailyAssignment.userId, user.id)))
		.returning({
			id: dailyAssignment.id,
			status: dailyAssignment.status,
			assignedDate: dailyAssignment.assignedDate,
		});

	return c.json({
		success: true,
		assignment: updated,
		message: "Assignment skipped successfully",
	});
}

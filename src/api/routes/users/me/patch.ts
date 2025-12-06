import { eq } from "drizzle-orm";
import type { Context } from "hono";
import { db } from "../../../db";
import { user } from "../../../db/schema";
import type { AuthVariables } from "../../../lib/auth/middleware";
import { UpdateUserSchema } from "../../../lib/validations/user";

/**
 * PATCH /api/users/me - Update basic user info (name, image).
 */
export async function updateCurrentUser(
	c: Context<{ Variables: AuthVariables }>
): Promise<Response> {
	const currentUser = c.get("user");

	if (!currentUser) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	let body: unknown;
	try {
		body = await c.req.json();
	} catch {
		return c.json({ error: "Invalid JSON body" }, 400);
	}

	const parseResult = UpdateUserSchema.safeParse(body);
	if (!parseResult.success) {
		return c.json(
			{
				error: "Validation failed",
				details: parseResult.error.flatten().fieldErrors,
			},
			400
		);
	}

	const { name, image } = parseResult.data;

	// Build update object with only provided fields
	const updateData: { name?: string; image?: string | null; updatedAt: Date } = {
		updatedAt: new Date(),
	};

	if (name !== undefined) {
		updateData.name = name;
	}
	if (image !== undefined) {
		updateData.image = image;
	}

	const [updatedUser] = await db
		.update(user)
		.set(updateData)
		.where(eq(user.id, currentUser.id))
		.returning({
			id: user.id,
			email: user.email,
			name: user.name,
			image: user.image,
			emailVerified: user.emailVerified,
			updatedAt: user.updatedAt,
		});

	return c.json({
		success: true,
		user: updatedUser,
	});
}

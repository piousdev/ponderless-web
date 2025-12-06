import { eq } from "drizzle-orm";
import { Hono } from "hono";
import { db } from "../../../../db";
import { user } from "../../../../db/schema";
import { type AuthVariables, requireAuth } from "../../../../lib/auth/middleware";
import { isValidImage, optimizeAvatar } from "../../../../lib/image";
import { logger } from "../../../../lib/logger";
import { deleteFromR2, getKeyFromUrl, isR2Configured, uploadToR2 } from "../../../../lib/storage";

const avatarRoutes = new Hono<{ Variables: AuthVariables }>();

// All routes require authentication
avatarRoutes.use("*", requireAuth);

/**
 * POST /api/users/me/avatar - Upload profile image.
 * Accepts multipart/form-data with image file.
 * Uploads to R2 if configured, otherwise stores as data URL (dev only).
 */
avatarRoutes.post("/", async (c) => {
	const currentUser = c.get("user");

	if (!currentUser) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	try {
		const formData = await c.req.formData();
		const file = formData.get("avatar");

		if (!file || !(file instanceof File)) {
			return c.json({ error: "No avatar file provided" }, 400);
		}

		// Validate file type
		const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"];
		if (!allowedTypes.includes(file.type)) {
			return c.json(
				{
					error: "Invalid file type. Allowed: JPEG, PNG, WebP, GIF",
				},
				400
			);
		}

		// Validate file size (max 5MB for upload, will be compressed)
		const maxSize = 5 * 1024 * 1024;
		if (file.size > maxSize) {
			return c.json({ error: "File too large. Maximum size is 5MB" }, 400);
		}

		// Convert to buffer and validate it's a real image
		const rawBuffer = Buffer.from(await file.arrayBuffer());
		const valid = await isValidImage(rawBuffer);
		if (!valid) {
			return c.json({ error: "Invalid image file" }, 400);
		}

		// Optimize image: resize to 400x400, convert to WebP, compress
		const optimized = await optimizeAvatar(rawBuffer, {
			width: 400,
			height: 400,
			quality: 80,
		});

		logger.info(
			{
				userId: currentUser.id,
				originalSize: rawBuffer.length,
				optimizedSize: optimized.size,
				reduction: `${Math.round((1 - optimized.size / rawBuffer.length) * 100)}%`,
			},
			"Avatar image optimized"
		);

		let imageUrl: string;

		if (isR2Configured()) {
			// Upload optimized image to R2 storage
			const result = await uploadToR2(optimized.buffer, `avatar-${currentUser.id}.webp`, {
				contentType: "image/webp",
				folder: "avatars",
			});

			if (!result.success || !result.url) {
				logger.error({ error: result.error }, "Failed to upload avatar to R2");
				return c.json({ error: "Failed to upload avatar" }, 500);
			}

			imageUrl = result.url;

			// Delete old avatar from R2 if it exists
			if (currentUser.image) {
				const oldKey = getKeyFromUrl(currentUser.image);
				if (oldKey) {
					await deleteFromR2(oldKey);
				}
			}

			logger.info({ userId: currentUser.id, url: imageUrl }, "Avatar uploaded to R2");
		} else {
			// Development fallback: store as data URL
			// WARNING: Data URLs can cause cookie overflow issues
			logger.warn("R2 not configured, using data URL fallback (development only)");
			const base64 = optimized.buffer.toString("base64");
			imageUrl = `data:image/webp;base64,${base64}`;
		}

		const updatedUsers = await db
			.update(user)
			.set({
				image: imageUrl,
				updatedAt: new Date(),
			})
			.where(eq(user.id, currentUser.id))
			.returning({
				id: user.id,
				image: user.image,
				updatedAt: user.updatedAt,
			});

		const updatedUser = updatedUsers[0];
		if (!updatedUser) {
			return c.json({ error: "Failed to update avatar" }, 500);
		}

		return c.json({
			success: true,
			message: "Avatar uploaded successfully",
			user: {
				image: updatedUser.image,
			},
		});
	} catch (error) {
		logger.error({ error }, "Avatar upload failed");
		return c.json({ error: "Failed to upload avatar" }, 500);
	}
});

/**
 * DELETE /api/users/me/avatar - Remove profile image.
 */
avatarRoutes.delete("/", async (c) => {
	const currentUser = c.get("user");

	if (!currentUser) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	// Delete from R2 if the image is stored there
	if (currentUser.image && isR2Configured()) {
		const key = getKeyFromUrl(currentUser.image);
		if (key) {
			await deleteFromR2(key);
			logger.info({ userId: currentUser.id, key }, "Avatar deleted from R2");
		}
	}

	const updatedUsers = await db
		.update(user)
		.set({
			image: null,
			updatedAt: new Date(),
		})
		.where(eq(user.id, currentUser.id))
		.returning({
			id: user.id,
			image: user.image,
			updatedAt: user.updatedAt,
		});

	const updatedUser = updatedUsers[0];
	if (!updatedUser) {
		return c.json({ error: "Failed to remove avatar" }, 500);
	}

	return c.json({
		success: true,
		message: "Avatar removed successfully",
		user: {
			image: updatedUser.image,
		},
	});
});

export { avatarRoutes };

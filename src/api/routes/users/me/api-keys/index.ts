import { createHash, randomBytes } from "node:crypto";
import { and, eq, isNull } from "drizzle-orm";
import { Hono } from "hono";
import { db } from "../../../../db";
import { apiKey } from "../../../../db/schema";
import { type AuthVariables, requireAuth } from "../../../../lib/auth/middleware";
import { UUIDSchema } from "../../../../lib/validations/auth";
import { CreateApiKeySchema, PaginationQuerySchema } from "../../../../lib/validations/user";

const apiKeysRoutes = new Hono<{ Variables: AuthVariables }>();

// All routes require authentication
apiKeysRoutes.use("*", requireAuth);

/**
 * Generate a secure API key.
 * Returns the key (to show to user once) and its hash (to store).
 */
function generateApiKey(): { key: string; prefix: string; hash: string } {
	const key = `pk_${randomBytes(32).toString("hex")}`;
	const prefix = key.substring(0, 12);
	const hash = createHash("sha256").update(key).digest("hex");
	return { key, prefix, hash };
}

/**
 * GET /api/users/me/api-keys - List all API keys.
 */
apiKeysRoutes.get("/", async (c) => {
	const currentUser = c.get("user");

	if (!currentUser) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	const query = c.req.query();
	const parseResult = PaginationQuerySchema.safeParse(query);

	if (!parseResult.success) {
		return c.json(
			{
				error: "Validation failed",
				details: parseResult.error.flatten().fieldErrors,
			},
			400
		);
	}

	const { page, limit } = parseResult.data;
	const offset = (page - 1) * limit;

	// Get active (non-revoked) API keys
	const keys = await db
		.select({
			id: apiKey.id,
			name: apiKey.name,
			keyPrefix: apiKey.keyPrefix,
			scopes: apiKey.scopes,
			expiresAt: apiKey.expiresAt,
			lastUsedAt: apiKey.lastUsedAt,
			lastUsedIp: apiKey.lastUsedIp,
			createdAt: apiKey.createdAt,
		})
		.from(apiKey)
		.where(and(eq(apiKey.userId, currentUser.id), isNull(apiKey.revokedAt)))
		.limit(limit)
		.offset(offset);

	// Get total count
	const countResult = await db
		.select({ id: apiKey.id })
		.from(apiKey)
		.where(and(eq(apiKey.userId, currentUser.id), isNull(apiKey.revokedAt)));

	const total = countResult.length;

	return c.json({
		apiKeys: keys,
		pagination: {
			page,
			limit,
			total,
			totalPages: Math.ceil(total / limit),
		},
	});
});

/**
 * POST /api/users/me/api-keys - Create new API key.
 * Returns the full key only once - it cannot be retrieved later.
 */
apiKeysRoutes.post("/", async (c) => {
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

	const parseResult = CreateApiKeySchema.safeParse(body);
	if (!parseResult.success) {
		return c.json(
			{
				error: "Validation failed",
				details: parseResult.error.flatten().fieldErrors,
			},
			400
		);
	}

	const { name, scopes, expiresInDays } = parseResult.data;

	// Check if user already has too many active keys
	const existingKeys = await db
		.select({ id: apiKey.id })
		.from(apiKey)
		.where(and(eq(apiKey.userId, currentUser.id), isNull(apiKey.revokedAt)));

	const maxKeys = 10;
	if (existingKeys.length >= maxKeys) {
		return c.json(
			{
				error: `Maximum ${maxKeys} API keys allowed. Please revoke an existing key first.`,
			},
			400
		);
	}

	// Generate the API key
	const { key, prefix, hash } = generateApiKey();

	// Calculate expiration date
	const expiresAt = expiresInDays
		? new Date(Date.now() + expiresInDays * 24 * 60 * 60 * 1000)
		: null;

	// Create the key record
	const [newKey] = await db
		.insert(apiKey)
		.values({
			userId: currentUser.id,
			name,
			keyPrefix: prefix,
			keyHash: hash,
			scopes,
			expiresAt,
		})
		.returning({
			id: apiKey.id,
			name: apiKey.name,
			keyPrefix: apiKey.keyPrefix,
			scopes: apiKey.scopes,
			expiresAt: apiKey.expiresAt,
			createdAt: apiKey.createdAt,
		});

	return c.json(
		{
			success: true,
			message: "API key created. Save this key - it will not be shown again.",
			apiKey: {
				...newKey,
				key, // The full key - only returned on creation
			},
		},
		201
	);
});

/**
 * DELETE /api/users/me/api-keys/:id - Revoke API key.
 */
apiKeysRoutes.delete("/:id", async (c) => {
	const currentUser = c.get("user");
	const keyId = c.req.param("id");

	if (!currentUser) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	// Validate key ID format
	const parseResult = UUIDSchema.safeParse(keyId);
	if (!parseResult.success) {
		return c.json({ error: "Invalid API key ID format" }, 400);
	}

	// Find the key
	const existingKeys = await db
		.select({ id: apiKey.id, revokedAt: apiKey.revokedAt })
		.from(apiKey)
		.where(and(eq(apiKey.id, keyId), eq(apiKey.userId, currentUser.id)))
		.limit(1);

	const existingKey = existingKeys[0];

	if (!existingKey) {
		return c.json({ error: "API key not found" }, 404);
	}

	if (existingKey.revokedAt) {
		return c.json({ error: "API key already revoked" }, 400);
	}

	// Revoke the key
	await db.update(apiKey).set({ revokedAt: new Date() }).where(eq(apiKey.id, keyId));

	return c.json({
		success: true,
		message: "API key revoked successfully",
	});
});

export { apiKeysRoutes };

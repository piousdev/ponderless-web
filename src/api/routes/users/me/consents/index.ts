import { and, eq } from "drizzle-orm";
import { Hono } from "hono";
import { db } from "../../../../db";
import { userConsent } from "../../../../db/schema";
import { type AuthVariables, requireAuth } from "../../../../lib/auth/middleware";
import { ConsentTypeSchema, GrantConsentSchema } from "../../../../lib/validations/user";

const consentsRoutes = new Hono<{ Variables: AuthVariables }>();

// All routes require authentication
consentsRoutes.use("*", requireAuth);

/**
 * GET /api/users/me/consents - List all user consents.
 */
consentsRoutes.get("/", async (c) => {
	const currentUser = c.get("user");

	if (!currentUser) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	const consents = await db
		.select({
			id: userConsent.id,
			consentType: userConsent.consentType,
			consentVersion: userConsent.consentVersion,
			granted: userConsent.granted,
			grantedAt: userConsent.grantedAt,
			revokedAt: userConsent.revokedAt,
			createdAt: userConsent.createdAt,
		})
		.from(userConsent)
		.where(eq(userConsent.userId, currentUser.id));

	// Group by consent type and get the latest for each
	const consentMap = new Map<string, (typeof consents)[0]>();
	for (const consent of consents) {
		const existing = consentMap.get(consent.consentType);
		if (!existing || consent.createdAt > existing.createdAt) {
			consentMap.set(consent.consentType, consent);
		}
	}

	return c.json({
		consents: Array.from(consentMap.values()),
		history: consents,
	});
});

/**
 * POST /api/users/me/consents - Grant consent.
 */
consentsRoutes.post("/", async (c) => {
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

	const parseResult = GrantConsentSchema.safeParse(body);
	if (!parseResult.success) {
		return c.json(
			{
				error: "Validation failed",
				details: parseResult.error.flatten().fieldErrors,
			},
			400
		);
	}

	const { type, version } = parseResult.data;

	// Get request context for audit
	const ipAddress =
		c.req.header("x-forwarded-for")?.split(",")[0] || c.req.header("x-real-ip") || "unknown";
	const userAgent = c.req.header("user-agent") || null;

	// Create new consent record
	const [newConsent] = await db
		.insert(userConsent)
		.values({
			userId: currentUser.id,
			consentType: type,
			consentVersion: version,
			granted: true,
			grantedAt: new Date(),
			ipAddress,
			userAgent,
		})
		.returning({
			id: userConsent.id,
			consentType: userConsent.consentType,
			consentVersion: userConsent.consentVersion,
			granted: userConsent.granted,
			grantedAt: userConsent.grantedAt,
			createdAt: userConsent.createdAt,
		});

	return c.json(
		{
			success: true,
			message: `Consent granted for ${type}`,
			consent: newConsent,
		},
		201
	);
});

/**
 * DELETE /api/users/me/consents/:type - Revoke consent.
 */
consentsRoutes.delete("/:type", async (c) => {
	const currentUser = c.get("user");
	const consentType = c.req.param("type");

	if (!currentUser) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	// Validate consent type
	const parseResult = ConsentTypeSchema.safeParse(consentType);
	if (!parseResult.success) {
		return c.json(
			{
				error: "Invalid consent type",
				allowed: ["terms", "privacy", "marketing", "analytics"],
			},
			400
		);
	}

	// Check if terms or privacy - these cannot be revoked while account exists
	if (consentType === "terms" || consentType === "privacy") {
		return c.json(
			{
				error: `Cannot revoke ${consentType} consent. To withdraw, please delete your account.`,
			},
			400
		);
	}

	// Get request context for audit
	const ipAddress =
		c.req.header("x-forwarded-for")?.split(",")[0] || c.req.header("x-real-ip") || "unknown";
	const userAgent = c.req.header("user-agent") || null;

	// Find existing active consent
	const existingConsents = await db
		.select()
		.from(userConsent)
		.where(
			and(
				eq(userConsent.userId, currentUser.id),
				eq(userConsent.consentType, consentType),
				eq(userConsent.granted, true)
			)
		)
		.orderBy(userConsent.createdAt)
		.limit(1);

	const existingConsent = existingConsents[0];

	if (!existingConsent) {
		return c.json({ error: "No active consent found for this type" }, 404);
	}

	// Create revocation record
	const [revokedConsent] = await db
		.insert(userConsent)
		.values({
			userId: currentUser.id,
			consentType,
			consentVersion: existingConsent.consentVersion,
			granted: false,
			revokedAt: new Date(),
			ipAddress,
			userAgent,
		})
		.returning({
			id: userConsent.id,
			consentType: userConsent.consentType,
			consentVersion: userConsent.consentVersion,
			granted: userConsent.granted,
			revokedAt: userConsent.revokedAt,
			createdAt: userConsent.createdAt,
		});

	return c.json({
		success: true,
		message: `Consent revoked for ${consentType}`,
		consent: revokedConsent,
	});
});

export { consentsRoutes };

import { desc, eq } from "drizzle-orm";
import { Hono } from "hono";
import { db } from "../../../../db";
import { batchJob, dataExportRequest } from "../../../../db/schema";
import { type AuthVariables, requireAuth } from "../../../../lib/auth/middleware";
import { UUIDSchema } from "../../../../lib/validations/auth";
import { PaginationQuerySchema, RequestDataExportSchema } from "../../../../lib/validations/user";

const dataExportRoutes = new Hono<{ Variables: AuthVariables }>();

// All routes require authentication
dataExportRoutes.use("*", requireAuth);

/**
 * GET /api/users/me/data-export - List all data export requests.
 */
dataExportRoutes.get("/", async (c) => {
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

	const requests = await db
		.select({
			id: dataExportRequest.id,
			format: dataExportRequest.format,
			status: dataExportRequest.status,
			requestedAt: dataExportRequest.requestedAt,
			processedAt: dataExportRequest.processedAt,
			expiresAt: dataExportRequest.expiresAt,
			fileSizeBytes: dataExportRequest.fileSizeBytes,
		})
		.from(dataExportRequest)
		.where(eq(dataExportRequest.userId, currentUser.id))
		.orderBy(desc(dataExportRequest.requestedAt))
		.limit(limit)
		.offset(offset);

	// Get total count
	const countResult = await db
		.select({ id: dataExportRequest.id })
		.from(dataExportRequest)
		.where(eq(dataExportRequest.userId, currentUser.id));

	const total = countResult.length;

	return c.json({
		requests,
		pagination: {
			page,
			limit,
			total,
			totalPages: Math.ceil(total / limit),
		},
	});
});

/**
 * POST /api/users/me/data-export - Request new data export.
 * Creates a background job to generate the export.
 */
dataExportRoutes.post("/", async (c) => {
	const currentUser = c.get("user");

	if (!currentUser) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	let body: unknown;
	try {
		body = await c.req.json();
	} catch {
		body = {};
	}

	const parseResult = RequestDataExportSchema.safeParse(body);
	if (!parseResult.success) {
		return c.json(
			{
				error: "Validation failed",
				details: parseResult.error.flatten().fieldErrors,
			},
			400
		);
	}

	const { format } = parseResult.data;

	// Check for existing pending request
	const existingRequests = await db
		.select()
		.from(dataExportRequest)
		.where(eq(dataExportRequest.userId, currentUser.id))
		.orderBy(desc(dataExportRequest.requestedAt))
		.limit(1);

	const existingRequest = existingRequests[0];

	if (existingRequest) {
		if (existingRequest.status === "pending" || existingRequest.status === "processing") {
			return c.json({
				success: true,
				message: "Export request already in progress",
				request: {
					id: existingRequest.id,
					status: existingRequest.status,
					format: existingRequest.format,
					requestedAt: existingRequest.requestedAt,
				},
			});
		}

		// If completed and not expired, return existing
		if (
			existingRequest.status === "completed" &&
			existingRequest.downloadUrl &&
			existingRequest.expiresAt &&
			existingRequest.expiresAt > new Date()
		) {
			return c.json({
				success: true,
				message: "Export ready for download",
				request: {
					id: existingRequest.id,
					status: existingRequest.status,
					format: existingRequest.format,
					requestedAt: existingRequest.requestedAt,
					downloadUrl: existingRequest.downloadUrl,
					expiresAt: existingRequest.expiresAt,
					fileSizeBytes: existingRequest.fileSizeBytes,
				},
			});
		}
	}

	// Create new export request
	const [newRequest] = await db
		.insert(dataExportRequest)
		.values({
			userId: currentUser.id,
			format,
			status: "pending",
		})
		.returning({
			id: dataExportRequest.id,
			status: dataExportRequest.status,
			format: dataExportRequest.format,
			requestedAt: dataExportRequest.requestedAt,
		});

	// Create background job record
	await db.insert(batchJob).values({
		jobType: "data_export",
		startedAt: new Date(),
		status: "pending",
	});

	// TODO: Queue actual background job processing
	// This would typically use a job queue like BullMQ or similar

	return c.json(
		{
			success: true,
			message: "Export request created. You will be notified when it's ready.",
			request: newRequest,
		},
		201
	);
});

/**
 * GET /api/users/me/data-export/:id - Get specific export request status.
 */
dataExportRoutes.get("/:id", async (c) => {
	const currentUser = c.get("user");
	const exportId = c.req.param("id");

	if (!currentUser) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	const parseResult = UUIDSchema.safeParse(exportId);
	if (!parseResult.success) {
		return c.json({ error: "Invalid export ID format" }, 400);
	}

	const requests = await db
		.select()
		.from(dataExportRequest)
		.where(eq(dataExportRequest.id, exportId))
		.limit(1);

	const request = requests[0];

	if (!request) {
		return c.json({ error: "Export request not found" }, 404);
	}

	// Verify ownership
	if (request.userId !== currentUser.id) {
		return c.json({ error: "Export request not found" }, 404);
	}

	return c.json({
		request: {
			id: request.id,
			status: request.status,
			format: request.format,
			requestedAt: request.requestedAt,
			processedAt: request.processedAt,
			downloadUrl:
				request.status === "completed" && request.expiresAt && request.expiresAt > new Date()
					? request.downloadUrl
					: null,
			expiresAt: request.expiresAt,
			fileSizeBytes: request.fileSizeBytes,
		},
	});
});

export { dataExportRoutes };

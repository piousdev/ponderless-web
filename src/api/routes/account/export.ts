import { desc, eq } from "drizzle-orm";
import type { Context } from "hono";
import { db } from "../../db";
import { dataExportRequest } from "../../db/schema";
import type { AuthVariables } from "../../lib/auth/middleware";
import { ExportDataSchema } from "../../lib/validations/auth";

/**
 * POST /api/account/export - Request GDPR data export.
 * Creates a data export request that will be processed asynchronously.
 * Returns existing pending request if one exists.
 */
export async function requestDataExport(
	c: Context<{ Variables: AuthVariables }>
): Promise<Response> {
	const user = c.get("user");

	if (!user) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	let body: unknown;
	try {
		body = await c.req.json();
	} catch {
		// Default to JSON format if no body provided
		body = {};
	}

	const parseResult = ExportDataSchema.safeParse(body);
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
		.where(eq(dataExportRequest.userId, user.id))
		.orderBy(desc(dataExportRequest.requestedAt))
		.limit(1);

	const existingRequest = existingRequests[0];

	if (existingRequest) {
		// If there's a pending request, return it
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

		// If there's a completed request with valid download URL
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
			userId: user.id,
			format,
			status: "pending",
		})
		.returning({
			id: dataExportRequest.id,
			status: dataExportRequest.status,
			format: dataExportRequest.format,
			requestedAt: dataExportRequest.requestedAt,
		});

	// TODO: Queue background job to process the export
	// This would typically be handled by a job queue like BullMQ

	return c.json(
		{
			success: true,
			message: "Export request created. You will be notified when it's ready.",
			request: newRequest,
		},
		201
	);
}

/**
 * GET /api/account/export - Get status of data export request.
 */
export async function getExportStatus(c: Context<{ Variables: AuthVariables }>): Promise<Response> {
	const user = c.get("user");

	if (!user) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	const latestRequests = await db
		.select()
		.from(dataExportRequest)
		.where(eq(dataExportRequest.userId, user.id))
		.orderBy(desc(dataExportRequest.requestedAt))
		.limit(1);

	const request = latestRequests[0];

	if (!request) {
		return c.json({ error: "No export request found" }, 404);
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
}

import type { Context } from "hono";
import { HTTPException } from "hono/http-exception";

type ErrorResponse = {
	readonly success: false;
	readonly error: {
		readonly message: string;
		readonly code: string;
		readonly status: number;
	};
};

function createErrorResponse(message: string, code: string, status: number): ErrorResponse {
	return {
		success: false,
		error: {
			message,
			code,
			status,
		},
	};
}

function handleHTTPException(err: HTTPException, c: Context): Response {
	const status = err.status;
	const message = err.message || "An error occurred";
	const code = `HTTP_${status}`;

	return c.json(createErrorResponse(message, code, status), status);
}

function handleUnknownError(err: Error, c: Context): Response {
	const status = 500;
	const message = process.env.NODE_ENV === "production" ? "Internal Server Error" : err.message;
	const code = "INTERNAL_SERVER_ERROR";

	return c.json(createErrorResponse(message, code, status), status);
}

export function errorHandler(err: Error, c: Context): Response {
	if (err instanceof HTTPException) {
		return handleHTTPException(err, c);
	}

	return handleUnknownError(err, c);
}

export function notFoundHandler(c: Context): Response {
	return c.json(createErrorResponse("Resource not found", "NOT_FOUND", 404), 404);
}

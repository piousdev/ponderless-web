/**
 * Confirmation Token Utilities
 *
 * Two-step confirmation for destructive operations.
 * Step 1: Returns a token with operation details
 * Step 2: Requires token to execute the operation
 */

import { z } from "zod";

/**
 * Token expiry time in milliseconds (5 minutes)
 */
const TOKEN_EXPIRY_MS = 5 * 60 * 1000;

/**
 * Supported destructive operations
 */
export type DestructiveOperation =
	| "exercise:delete"
	| "exercise:delete:permanent"
	| "module:delete"
	| "module:delete:permanent"
	| "ai_template:delete"
	| "user:ban"
	| "user:delete"
	| "user:delete:permanent"
	| "feedback:delete";

/**
 * Token payload structure
 */
export interface ConfirmationTokenPayload {
	operation: DestructiveOperation;
	resourceType: string;
	resourceId: string;
	actorId: string;
	expiresAt: number;
	impact?: {
		affectedRecords?: number;
		cascadeDeletes?: Array<{ type: string; count: number }>;
		warning?: string;
	};
}

/**
 * Confirmation request response
 */
export interface ConfirmationRequest {
	confirmationToken: string;
	expiresAt: string;
	operation: DestructiveOperation;
	resourceType: string;
	resourceId: string;
	impact?: ConfirmationTokenPayload["impact"];
	warning: string;
}

/**
 * Confirmation token validation schema
 */
export const ConfirmationTokenSchema = z.object({
	confirmationToken: z.string().min(1),
});

/**
 * Encode confirmation token
 */
export function encodeConfirmationToken(payload: ConfirmationTokenPayload): string {
	// Add HMAC signature for tamper protection in production
	// For now, using base64 encoding with expiry
	const data = JSON.stringify(payload);
	return Buffer.from(data).toString("base64url");
}

/**
 * Decode and validate confirmation token
 */
export function decodeConfirmationToken(token: string): ConfirmationTokenPayload | null {
	try {
		const decoded = Buffer.from(token, "base64url").toString("utf-8");
		const payload = JSON.parse(decoded) as ConfirmationTokenPayload;

		// Validate required fields
		if (!payload.operation || !payload.resourceType || !payload.resourceId || !payload.expiresAt) {
			return null;
		}

		// Check expiry
		if (Date.now() > payload.expiresAt) {
			return null;
		}

		return payload;
	} catch {
		return null;
	}
}

/**
 * Generate a confirmation request for a destructive operation
 */
export function generateConfirmationRequest(
	operation: DestructiveOperation,
	resourceType: string,
	resourceId: string,
	actorId: string,
	impact?: ConfirmationTokenPayload["impact"]
): ConfirmationRequest {
	const expiresAt = Date.now() + TOKEN_EXPIRY_MS;

	const payload: ConfirmationTokenPayload = {
		operation,
		resourceType,
		resourceId,
		actorId,
		expiresAt,
		impact,
	};

	const token = encodeConfirmationToken(payload);

	// Generate appropriate warning message
	let warning = `This action will ${getOperationDescription(operation)} ${resourceType} ${resourceId}.`;

	if (impact?.cascadeDeletes && impact.cascadeDeletes.length > 0) {
		const cascadeDesc = impact.cascadeDeletes.map((c) => `${c.count} ${c.type}`).join(", ");
		warning += ` This will also delete: ${cascadeDesc}.`;
	}

	if (impact?.warning) {
		warning += ` ${impact.warning}`;
	}

	return {
		confirmationToken: token,
		expiresAt: new Date(expiresAt).toISOString(),
		operation,
		resourceType,
		resourceId,
		impact,
		warning,
	};
}

/**
 * Validate a confirmation token against the expected operation
 */
export function validateConfirmationToken(
	token: string,
	expectedOperation: DestructiveOperation,
	expectedResourceId: string,
	expectedActorId: string
): { valid: true; payload: ConfirmationTokenPayload } | { valid: false; error: string } {
	const payload = decodeConfirmationToken(token);

	if (!payload) {
		return { valid: false, error: "Invalid or expired confirmation token" };
	}

	if (payload.operation !== expectedOperation) {
		return { valid: false, error: "Token operation mismatch" };
	}

	if (payload.resourceId !== expectedResourceId) {
		return { valid: false, error: "Token resource mismatch" };
	}

	if (payload.actorId !== expectedActorId) {
		return { valid: false, error: "Token actor mismatch" };
	}

	return { valid: true, payload };
}

/**
 * Get human-readable operation description
 */
function getOperationDescription(operation: DestructiveOperation): string {
	const descriptions: Record<DestructiveOperation, string> = {
		"exercise:delete": "soft delete",
		"exercise:delete:permanent": "permanently delete",
		"module:delete": "soft delete",
		"module:delete:permanent": "permanently delete",
		"ai_template:delete": "delete",
		"user:ban": "ban",
		"user:delete": "soft delete",
		"user:delete:permanent": "permanently delete",
		"feedback:delete": "delete",
	};
	return descriptions[operation] || operation;
}

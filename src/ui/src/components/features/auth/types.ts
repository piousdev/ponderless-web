import type { User } from "better-auth";

/**
 * Auth response from successful sign-in
 */
export interface AuthResponse {
	readonly user: User;
	readonly token?: string | null;
	readonly redirect?: boolean;
	readonly url?: string;
}

/**
 * Auth error response
 */
export interface AuthErrorResponse {
	readonly message: string;
	readonly code?: string;
	readonly details?: Record<string, unknown>;
}

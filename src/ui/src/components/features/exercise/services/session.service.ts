/**
 * Exercise session API service
 */
import { api } from "@/lib/api/client";
import type {
	CreateSessionRequest,
	ExerciseSession,
	FullSessionResponse,
	SessionResponse,
	UpdateSessionRequest,
} from "../exercise.types";

const BASE_URL = "/exercise-sessions";

/**
 * Create a new exercise session
 */
export async function createSession(data: CreateSessionRequest): Promise<SessionResponse> {
	const response = await api<SessionResponse>(BASE_URL, {
		method: "POST",
		body: data,
	});
	return response;
}

/**
 * Get a session by ID with full exercise details
 */
export async function getSession(sessionId: string): Promise<FullSessionResponse> {
	const response = await api<FullSessionResponse>(`${BASE_URL}/${sessionId}`);
	return response;
}

/**
 * Get active (in_progress) session for resumption
 */
export async function getActiveSession(params?: {
	moduleId?: string;
	entryPoint?: string;
}): Promise<{ session: ExerciseSession | null }> {
	const searchParams = new URLSearchParams();
	if (params?.moduleId) {
		searchParams.set("moduleId", params.moduleId);
	}
	if (params?.entryPoint) {
		searchParams.set("entryPoint", params.entryPoint);
	}

	const queryString = searchParams.toString();
	const url = queryString ? `${BASE_URL}/active?${queryString}` : `${BASE_URL}/active`;

	const response = await api<{ session: ExerciseSession | null }>(url);
	return response;
}

/**
 * Update a session (progress, status, scores)
 */
export async function updateSession(
	sessionId: string,
	data: UpdateSessionRequest
): Promise<{ success: boolean; session: ExerciseSession }> {
	const response = await api<{ success: boolean; session: ExerciseSession }>(
		`${BASE_URL}/${sessionId}`,
		{
			method: "PATCH",
			body: data,
		}
	);
	return response;
}

/**
 * List sessions with pagination
 */
export async function listSessions(params?: {
	page?: number;
	limit?: number;
	moduleId?: string;
	status?: string;
	entryPoint?: string;
	sort?: string;
	order?: "asc" | "desc";
}): Promise<{
	sessions: readonly ExerciseSession[];
	pagination: {
		page: number;
		limit: number;
		total: number;
		totalPages: number;
		hasMore: boolean;
	};
}> {
	const searchParams = new URLSearchParams();
	if (params?.page) {
		searchParams.set("page", String(params.page));
	}
	if (params?.limit) {
		searchParams.set("limit", String(params.limit));
	}
	if (params?.moduleId) {
		searchParams.set("moduleId", params.moduleId);
	}
	if (params?.status) {
		searchParams.set("status", params.status);
	}
	if (params?.entryPoint) {
		searchParams.set("entryPoint", params.entryPoint);
	}
	if (params?.sort) {
		searchParams.set("sort", params.sort);
	}
	if (params?.order) {
		searchParams.set("order", params.order);
	}

	const queryString = searchParams.toString();
	const url = queryString ? `${BASE_URL}?${queryString}` : BASE_URL;

	const response = await api<{
		sessions: readonly ExerciseSession[];
		pagination: {
			page: number;
			limit: number;
			total: number;
			totalPages: number;
			hasMore: boolean;
		};
	}>(url);
	return response;
}

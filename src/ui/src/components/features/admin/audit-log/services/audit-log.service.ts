/**
 * Audit Log Service
 *
 * API calls for audit log management
 */

import { api } from "@/lib/api";
import type {
	AuditLogActionsResponse,
	AuditLogDetailResponse,
	AuditLogFilters,
	AuditLogListResponse,
	AuditLogResourceTypesResponse,
	AuditLogStatsResponse,
} from "../audit-log.types";

const BASE_PATH = "/admin/audit-log";

/**
 * Fetch audit log entries with optional filters
 */
export async function fetchAuditLogs(filters?: AuditLogFilters): Promise<AuditLogListResponse> {
	const params = new URLSearchParams();

	if (filters?.page) params.set("page", String(filters.page));
	if (filters?.limit) params.set("limit", String(filters.limit));
	if (filters?.action) params.set("action", filters.action);
	if (filters?.resourceType) params.set("resourceType", filters.resourceType);
	if (filters?.userId) params.set("userId", filters.userId);
	if (filters?.startDate) params.set("startDate", filters.startDate);
	if (filters?.endDate) params.set("endDate", filters.endDate);

	const queryString = params.toString();
	const url = queryString ? `${BASE_PATH}?${queryString}` : BASE_PATH;

	return api<AuditLogListResponse>(url);
}

/**
 * Fetch a single audit log entry by ID
 */
export async function fetchAuditLogEntry(id: string): Promise<AuditLogDetailResponse> {
	return api<AuditLogDetailResponse>(`${BASE_PATH}/${id}`);
}

/**
 * Fetch distinct actions for filtering
 */
export async function fetchAuditLogActions(): Promise<AuditLogActionsResponse> {
	return api<AuditLogActionsResponse>(`${BASE_PATH}/actions`);
}

/**
 * Fetch distinct resource types for filtering
 */
export async function fetchAuditLogResourceTypes(): Promise<AuditLogResourceTypesResponse> {
	return api<AuditLogResourceTypesResponse>(`${BASE_PATH}/resource-types`);
}

/**
 * Fetch audit log statistics
 */
export async function fetchAuditLogStats(): Promise<AuditLogStatsResponse> {
	return api<AuditLogStatsResponse>(`${BASE_PATH}/stats`);
}

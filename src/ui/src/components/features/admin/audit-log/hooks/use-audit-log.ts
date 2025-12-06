/**
 * Audit Log Hooks
 *
 * React Query hooks for audit log data fetching
 */

import { useQuery } from "@tanstack/react-query";
import type { AuditLogFilters } from "../audit-log.types";
import {
	fetchAuditLogActions,
	fetchAuditLogEntry,
	fetchAuditLogResourceTypes,
	fetchAuditLogStats,
	fetchAuditLogs,
} from "../services";

/**
 * Query keys for audit log queries
 */
export const auditLogQueryKeys = {
	all: ["audit-log"] as const,
	list: (filters?: AuditLogFilters) => [...auditLogQueryKeys.all, "list", filters] as const,
	detail: (id: string) => [...auditLogQueryKeys.all, "detail", id] as const,
	actions: () => [...auditLogQueryKeys.all, "actions"] as const,
	resourceTypes: () => [...auditLogQueryKeys.all, "resource-types"] as const,
	stats: () => [...auditLogQueryKeys.all, "stats"] as const,
};

/**
 * Hook to fetch audit log entries with filters
 */
export function useAuditLogs(filters?: AuditLogFilters) {
	return useQuery({
		queryKey: auditLogQueryKeys.list(filters),
		queryFn: () => fetchAuditLogs(filters),
	});
}

/**
 * Hook to fetch a single audit log entry
 */
export function useAuditLogEntry(id: string | null) {
	return useQuery({
		queryKey: auditLogQueryKeys.detail(id ?? ""),
		queryFn: () => fetchAuditLogEntry(id as string),
		enabled: !!id,
	});
}

/**
 * Hook to fetch available actions for filtering
 */
export function useAuditLogActions() {
	return useQuery({
		queryKey: auditLogQueryKeys.actions(),
		queryFn: fetchAuditLogActions,
		staleTime: 5 * 60 * 1000, // 5 minutes
	});
}

/**
 * Hook to fetch available resource types for filtering
 */
export function useAuditLogResourceTypes() {
	return useQuery({
		queryKey: auditLogQueryKeys.resourceTypes(),
		queryFn: fetchAuditLogResourceTypes,
		staleTime: 5 * 60 * 1000, // 5 minutes
	});
}

/**
 * Hook to fetch audit log statistics
 */
export function useAuditLogStats() {
	return useQuery({
		queryKey: auditLogQueryKeys.stats(),
		queryFn: fetchAuditLogStats,
		refetchInterval: 60 * 1000, // Refresh every minute
	});
}

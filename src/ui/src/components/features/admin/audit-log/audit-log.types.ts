/**
 * Audit Log Types
 *
 * Type definitions for the audit log admin feature
 */

import type { User } from "../users";

/**
 * Single audit log entry
 */
export interface AuditLogEntry {
	readonly id: string;
	readonly userId: string | null;
	readonly actorType: "user" | "system" | "api";
	readonly action: string;
	readonly resourceType: string;
	readonly resourceId: string | null;
	readonly changes: Record<string, unknown> | null;
	readonly metadata: Record<string, unknown> | null;
	readonly ipAddress: string | null;
	readonly userAgent: string | null;
	readonly createdAt: string;
	readonly userName: string | null;
	readonly userEmail: string | null;
}

/**
 * Audit log list response from API
 */
export interface AuditLogListResponse {
	readonly success: boolean;
	readonly entries: readonly AuditLogEntry[];
	readonly pagination: {
		readonly page: number;
		readonly limit: number;
		readonly total: number;
		readonly totalPages: number;
	};
}

/**
 * Audit log detail response from API
 */
export interface AuditLogDetailResponse {
	readonly success: boolean;
	readonly entry: AuditLogEntry;
}

/**
 * Actions list response
 */
export interface AuditLogActionsResponse {
	readonly success: boolean;
	readonly actions: readonly string[];
}

/**
 * Resource types list response
 */
export interface AuditLogResourceTypesResponse {
	readonly success: boolean;
	readonly resourceTypes: readonly string[];
}

/**
 * Audit log statistics
 */
export interface AuditLogStats {
	readonly total: number;
	readonly last24h: number;
	readonly last7d: number;
	readonly byResourceType: readonly {
		readonly resourceType: string;
		readonly count: number;
	}[];
}

/**
 * Stats response from API
 */
export interface AuditLogStatsResponse {
	readonly success: boolean;
	readonly stats: AuditLogStats;
}

/**
 * Filter parameters for audit log list
 */
export interface AuditLogFilters {
	readonly page?: number;
	readonly limit?: number;
	readonly action?: string;
	readonly resourceType?: string;
	readonly userId?: string;
	readonly startDate?: string;
	readonly endDate?: string;
}

/**
 * Props for the main AuditLogContent component
 */
export interface AuditLogContentProps {
	readonly user: User;
}

/**
 * Props for the audit log list component
 */
export interface AuditLogListProps {
	readonly entries: readonly AuditLogEntry[];
	readonly isLoading?: boolean;
	readonly onViewDetails?: (entry: AuditLogEntry) => void;
}

/**
 * Props for the audit log detail dialog
 */
export interface AuditLogDetailDialogProps {
	readonly entry: AuditLogEntry | null;
	readonly open: boolean;
	readonly onOpenChange: (open: boolean) => void;
}

/**
 * Props for the audit log stats cards
 */
export interface AuditLogStatsCardsProps {
	readonly stats: AuditLogStats | undefined;
	readonly isLoading?: boolean;
}

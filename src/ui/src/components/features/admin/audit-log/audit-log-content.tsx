/**
 * AuditLogContent Component
 *
 * Main content component for the audit log admin page
 */

import { FileText, RefreshCw } from "lucide-react";
import { useState } from "react";
import { AdminPageHeader, EmptyState } from "@/components/features/admin";
import { ErrorBoundary } from "@/components/features/common/error-boundary";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { QueryProvider } from "@/lib/query";
import type { AuditLogContentProps, AuditLogEntry, AuditLogFilters } from "./audit-log.types";
import { AuditLogDetailDialog, AuditLogList, AuditLogStatsCards } from "./components";
import {
	useAuditLogActions,
	useAuditLogResourceTypes,
	useAuditLogStats,
	useAuditLogs,
} from "./hooks";

function AuditLogContentInner({ user: _user }: AuditLogContentProps) {
	const [filters, setFilters] = useState<AuditLogFilters>({
		page: 1,
		limit: 50,
	});
	const [selectedEntry, setSelectedEntry] = useState<AuditLogEntry | null>(null);

	const { data: logsData, isLoading: logsLoading, refetch, isRefetching } = useAuditLogs(filters);
	const { data: statsData, isLoading: statsLoading } = useAuditLogStats();
	const { data: actionsData } = useAuditLogActions();
	const { data: resourceTypesData } = useAuditLogResourceTypes();

	const handleFilterChange = (key: keyof AuditLogFilters, value: string | undefined) => {
		setFilters((prev) => ({
			...prev,
			[key]: value === "all" ? undefined : value,
			page: 1, // Reset to first page when filter changes
		}));
	};

	const handlePageChange = (newPage: number) => {
		setFilters((prev) => ({
			...prev,
			page: newPage,
		}));
	};

	const entries = logsData?.entries ?? [];
	const pagination = logsData?.pagination;
	const actions = actionsData?.actions ?? [];
	const resourceTypes = resourceTypesData?.resourceTypes ?? [];

	return (
		<div className="space-y-6">
			<AdminPageHeader
				title="Audit Log"
				description="View system activity and changes"
				testId="audit-log-header"
				actions={
					<Button
						variant="outline"
						size="sm"
						onClick={() => refetch()}
						disabled={isRefetching}
						data-testid="refresh-audit-log"
					>
						<RefreshCw className={`mr-2 h-4 w-4 ${isRefetching ? "animate-spin" : ""}`} />
						Refresh
					</Button>
				}
			/>

			{/* Stats */}
			<AuditLogStatsCards stats={statsData?.stats} isLoading={statsLoading} />

			{/* Filters */}
			<Card>
				<CardHeader>
					<CardTitle className="text-base">Filters</CardTitle>
				</CardHeader>
				<CardContent>
					<div className="flex flex-wrap gap-4">
						<div className="w-[200px]">
							<Select
								value={filters.action ?? "all"}
								onValueChange={(value) => handleFilterChange("action", value)}
							>
								<SelectTrigger data-testid="filter-action">
									<SelectValue placeholder="All Actions" />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="all">All Actions</SelectItem>
									{actions.map((action) => (
										<SelectItem key={action} value={action}>
											{action}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>

						<div className="w-[200px]">
							<Select
								value={filters.resourceType ?? "all"}
								onValueChange={(value) => handleFilterChange("resourceType", value)}
							>
								<SelectTrigger data-testid="filter-resource-type">
									<SelectValue placeholder="All Resource Types" />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="all">All Resource Types</SelectItem>
									{resourceTypes.map((type) => (
										<SelectItem key={type} value={type}>
											{type}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>

						<div className="w-[120px]">
							<Select
								value={String(filters.limit ?? 50)}
								onValueChange={(value) =>
									setFilters((prev) => ({ ...prev, limit: Number(value), page: 1 }))
								}
							>
								<SelectTrigger data-testid="filter-limit">
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="25">25 per page</SelectItem>
									<SelectItem value="50">50 per page</SelectItem>
									<SelectItem value="100">100 per page</SelectItem>
								</SelectContent>
							</Select>
						</div>
					</div>
				</CardContent>
			</Card>

			{/* List */}
			{!logsLoading && entries.length === 0 ? (
				<EmptyState
					icon={FileText}
					title="No audit log entries"
					description="No audit log entries match the current filters"
				/>
			) : (
				<>
					<AuditLogList
						entries={entries}
						isLoading={logsLoading}
						onViewDetails={setSelectedEntry}
					/>

					{/* Pagination */}
					{pagination && pagination.totalPages > 1 && (
						<div className="flex items-center justify-between" data-testid="pagination">
							<span className="text-muted-foreground text-sm">
								Showing {(pagination.page - 1) * pagination.limit + 1} to{" "}
								{Math.min(pagination.page * pagination.limit, pagination.total)} of{" "}
								{pagination.total} entries
							</span>
							<div className="flex gap-2">
								<Button
									variant="outline"
									size="sm"
									onClick={() => handlePageChange(pagination.page - 1)}
									disabled={pagination.page <= 1}
								>
									Previous
								</Button>
								<Button
									variant="outline"
									size="sm"
									onClick={() => handlePageChange(pagination.page + 1)}
									disabled={pagination.page >= pagination.totalPages}
								>
									Next
								</Button>
							</div>
						</div>
					)}
				</>
			)}

			{/* Detail Dialog */}
			<AuditLogDetailDialog
				entry={selectedEntry}
				open={!!selectedEntry}
				onOpenChange={(open) => !open && setSelectedEntry(null)}
			/>
		</div>
	);
}

export function AuditLogContent(props: AuditLogContentProps) {
	return (
		<QueryProvider>
			<ErrorBoundary>
				<AuditLogContentInner {...props} />
			</ErrorBoundary>
		</QueryProvider>
	);
}

/**
 * FeedbackList Component
 *
 * Displays a paginated, filterable list of feedback items (exercise or app).
 */

import { formatDistanceToNow } from "date-fns";
import { MessageCircle, MoreHorizontal, Star } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import {
	AdminDataTable,
	AdminEmptyState,
	AdminFilters,
	BulkActionBar,
	type ColumnDef,
	type FilterDefinition,
	type FilterValues,
	type PaginationState,
	type SortState,
} from "@/components/features/admin";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import type {
	AppFeedback,
	AppFeedbackStatus,
	AppFeedbackType,
	ExerciseFeedback,
	FeedbackListProps,
	FeedbackStatus,
	Priority,
} from "../../feedback.types";
import { useAppFeedbackList, useBatchFeedbackAction, useExerciseFeedbackList } from "../../hooks";

// Status badge variants
const exerciseStatusVariants: Record<
	FeedbackStatus,
	"default" | "secondary" | "destructive" | "outline"
> = {
	pending: "outline",
	reviewed: "secondary",
	addressed: "default",
	dismissed: "destructive",
};

const appStatusVariants: Record<
	AppFeedbackStatus,
	"default" | "secondary" | "destructive" | "outline"
> = {
	new: "outline",
	in_progress: "secondary",
	resolved: "default",
	wont_fix: "destructive",
};

const priorityVariants: Record<Priority, "default" | "secondary" | "destructive" | "outline"> = {
	low: "outline",
	medium: "secondary",
	high: "default",
	critical: "destructive",
};

// Exercise feedback columns - using cell accessor pattern
const exerciseColumns: ColumnDef<ExerciseFeedback>[] = [
	{
		id: "exercise",
		header: "Exercise",
		cell: (row) => (
			<div className="max-w-[200px] truncate font-medium">
				{row.exerciseTitle || "Unknown Exercise"}
			</div>
		),
		sortable: true,
	},
	{
		id: "user",
		header: "User",
		cell: (row) => (
			<div className="max-w-[150px] truncate text-sm text-muted-foreground">
				{row.userName || row.userEmail || "Anonymous"}
			</div>
		),
	},
	{
		id: "rating",
		header: "Rating",
		cell: (row) => (
			<div className="flex items-center gap-1">
				{[1, 2, 3, 4, 5].map((starNum) => (
					<Star
						key={`star-${starNum}`}
						className={cn(
							"h-3.5 w-3.5",
							starNum <= row.rating ? "fill-yellow-400 text-yellow-400" : "text-muted-foreground/30"
						)}
					/>
				))}
			</div>
		),
		sortable: true,
	},
	{
		id: "comment",
		header: "Comment",
		cell: (row) => (
			<div className="max-w-[250px] truncate text-sm text-muted-foreground">
				{row.comment || <span className="italic">No comment</span>}
			</div>
		),
	},
	{
		id: "status",
		header: "Status",
		cell: (row) => (
			<Badge variant={exerciseStatusVariants[row.status]}>
				{row.status.charAt(0).toUpperCase() + row.status.slice(1)}
			</Badge>
		),
	},
	{
		id: "createdAt",
		header: "Date",
		cell: (row) => (
			<span className="text-sm text-muted-foreground">
				{formatDistanceToNow(new Date(row.createdAt), { addSuffix: true })}
			</span>
		),
		sortable: true,
	},
];

// App feedback columns
const appColumns: ColumnDef<AppFeedback>[] = [
	{
		id: "type",
		header: "Type",
		cell: (row) => {
			const typeLabels: Record<AppFeedbackType, string> = {
				bug_report: "Bug Report",
				feature_request: "Feature Request",
				general: "General",
			};
			return <Badge variant="outline">{typeLabels[row.type] || row.type}</Badge>;
		},
	},
	{
		id: "user",
		header: "User",
		cell: (row) => (
			<div className="max-w-[150px] truncate text-sm text-muted-foreground">
				{row.userName || row.userEmail || row.email || "Anonymous"}
			</div>
		),
	},
	{
		id: "subject",
		header: "Subject",
		cell: (row) => (
			<div className="max-w-[200px] truncate font-medium">
				{row.subject || <span className="text-muted-foreground italic">No subject</span>}
			</div>
		),
	},
	{
		id: "message",
		header: "Message",
		cell: (row) => (
			<div className="max-w-[250px] truncate text-sm text-muted-foreground">{row.message}</div>
		),
	},
	{
		id: "priority",
		header: "Priority",
		cell: (row) =>
			row.priority ? (
				<Badge variant={priorityVariants[row.priority]}>
					{row.priority.charAt(0).toUpperCase() + row.priority.slice(1)}
				</Badge>
			) : (
				<span className="text-muted-foreground">—</span>
			),
		sortable: true,
	},
	{
		id: "status",
		header: "Status",
		cell: (row) => {
			const statusLabels: Record<AppFeedbackStatus, string> = {
				new: "New",
				in_progress: "In Progress",
				resolved: "Resolved",
				wont_fix: "Won't Fix",
			};
			return <Badge variant={appStatusVariants[row.status]}>{statusLabels[row.status]}</Badge>;
		},
	},
	{
		id: "createdAt",
		header: "Date",
		cell: (row) => (
			<span className="text-sm text-muted-foreground">
				{formatDistanceToNow(new Date(row.createdAt), { addSuffix: true })}
			</span>
		),
		sortable: true,
	},
];

// Filter definitions
const exerciseFilters: FilterDefinition[] = [
	{
		id: "status",
		label: "Status",
		type: "select",
		options: [
			{ value: "pending", label: "Pending" },
			{ value: "reviewed", label: "Reviewed" },
			{ value: "addressed", label: "Addressed" },
			{ value: "dismissed", label: "Dismissed" },
		],
	},
	{
		id: "rating",
		label: "Rating",
		type: "select",
		options: [
			{ value: "1", label: "1 Star" },
			{ value: "2", label: "2 Stars" },
			{ value: "3", label: "3 Stars" },
			{ value: "4", label: "4 Stars" },
			{ value: "5", label: "5 Stars" },
		],
	},
];

const appFilters: FilterDefinition[] = [
	{
		id: "status",
		label: "Status",
		type: "select",
		options: [
			{ value: "new", label: "New" },
			{ value: "in_progress", label: "In Progress" },
			{ value: "resolved", label: "Resolved" },
			{ value: "wont_fix", label: "Won't Fix" },
		],
	},
	{
		id: "type",
		label: "Type",
		type: "select",
		options: [
			{ value: "bug_report", label: "Bug Report" },
			{ value: "feature_request", label: "Feature Request" },
			{ value: "general", label: "General" },
		],
	},
	{
		id: "priority",
		label: "Priority",
		type: "select",
		options: [
			{ value: "low", label: "Low" },
			{ value: "medium", label: "Medium" },
			{ value: "high", label: "High" },
			{ value: "critical", label: "Critical" },
		],
	},
];

export function FeedbackList({ type, className }: FeedbackListProps) {
	const [pagination, setPagination] = useState<PaginationState>({
		page: 1,
		pageSize: 20,
		total: 0,
	});
	const [filters, setFilters] = useState<FilterValues>({});
	const [selectedIds, setSelectedIds] = useState<readonly (string | number)[]>([]);
	const [sort, setSort] = useState<SortState>({
		column: "createdAt",
		direction: "desc",
	});

	// Fetch data based on type
	const exerciseQuery = useExerciseFeedbackList(
		type === "exercise"
			? {
					page: pagination.page,
					limit: pagination.pageSize,
					status: filters.status as FeedbackStatus | undefined,
					rating: filters.rating ? Number(filters.rating) : undefined,
					sortBy: sort.column as "createdAt" | "rating",
					sortOrder: sort.direction,
				}
			: undefined
	);

	const appQuery = useAppFeedbackList(
		type === "app"
			? {
					page: pagination.page,
					limit: pagination.pageSize,
					status: filters.status as AppFeedbackStatus | undefined,
					type: filters.type as AppFeedbackType | undefined,
					priority: filters.priority as Priority | undefined,
					sortBy: sort.column as "createdAt" | "priority",
					sortOrder: sort.direction,
				}
			: undefined
	);

	const batchMutation = useBatchFeedbackAction();

	const { data, isLoading, error } = type === "exercise" ? exerciseQuery : appQuery;

	const handleFilterChange = useCallback((newFilters: FilterValues) => {
		setFilters(newFilters);
		setPagination((prev) => ({ ...prev, page: 1 }));
		setSelectedIds([]);
	}, []);

	const handleSortChange = useCallback((newSort: SortState) => {
		setSort(newSort);
		setPagination((prev) => ({ ...prev, page: 1 }));
	}, []);

	const handlePaginationChange = useCallback((newPagination: PaginationState) => {
		setPagination(newPagination);
		setSelectedIds([]);
	}, []);

	const handleSelectionChange = useCallback((ids: readonly (string | number)[]) => {
		setSelectedIds(ids);
	}, []);

	const handleBulkAction = useCallback(
		async (actionId: string) => {
			if (selectedIds.length === 0) return;

			await batchMutation.mutateAsync({
				feedbackType: type,
				ids: selectedIds as string[],
				action: actionId as "resolve" | "dismiss" | "delete",
			});

			setSelectedIds([]);
		},
		[selectedIds, type, batchMutation]
	);

	// Memoize columns with actions
	const columnsWithActions = useMemo(() => {
		const baseColumns = type === "exercise" ? exerciseColumns : appColumns;
		const actionsColumn: ColumnDef<ExerciseFeedback | AppFeedback> = {
			id: "actions",
			header: "",
			cell: (_row) => (
				<DropdownMenu>
					<DropdownMenuTrigger asChild>
						<Button variant="ghost" size="icon" className="h-8 w-8">
							<MoreHorizontal className="h-4 w-4" />
							<span className="sr-only">Actions</span>
						</Button>
					</DropdownMenuTrigger>
					<DropdownMenuContent align="end">
						<DropdownMenuItem>View Details</DropdownMenuItem>
						<DropdownMenuItem>Respond</DropdownMenuItem>
						<DropdownMenuItem>Mark as Resolved</DropdownMenuItem>
						<DropdownMenuItem className="text-destructive">Dismiss</DropdownMenuItem>
					</DropdownMenuContent>
				</DropdownMenu>
			),
		};
		return [...baseColumns, actionsColumn] as ColumnDef<ExerciseFeedback | AppFeedback>[];
	}, [type]);

	// Build bulk actions with onClick handlers
	const bulkActions = useMemo(
		() => [
			{
				id: "resolve",
				label: "Mark Resolved",
				variant: "default" as const,
				onClick: () => handleBulkAction("resolve"),
				disabled: batchMutation.isPending,
			},
			{
				id: "dismiss",
				label: "Dismiss",
				variant: "outline" as const,
				onClick: () => handleBulkAction("dismiss"),
				disabled: batchMutation.isPending,
			},
			{
				id: "delete",
				label: "Delete",
				variant: "destructive" as const,
				onClick: () => handleBulkAction("delete"),
				disabled: batchMutation.isPending,
			},
		],
		[handleBulkAction, batchMutation.isPending]
	);

	if (isLoading) {
		return (
			<div className={cn("space-y-4", className)}>
				<Skeleton className="h-10 w-full" />
				<Skeleton className="h-[400px] w-full" />
			</div>
		);
	}

	if (error) {
		return (
			<div
				className={cn("rounded-lg border border-destructive/50 bg-destructive/10 p-4", className)}
			>
				<p className="text-sm text-destructive">Failed to load feedback</p>
			</div>
		);
	}

	const items = data?.data ?? [];
	const paginationData = data?.pagination;

	// Update pagination total from response
	const currentPagination: PaginationState = paginationData
		? {
				page: paginationData.page,
				pageSize: paginationData.limit,
				total: paginationData.total,
			}
		: pagination;

	if (items.length === 0 && Object.keys(filters).length === 0) {
		return (
			<AdminEmptyState
				icon={MessageCircle}
				title={`No ${type} feedback yet`}
				description={
					type === "exercise"
						? "Exercise feedback will appear here once users rate exercises."
						: "App feedback will appear here once users submit feedback."
				}
			/>
		);
	}

	return (
		<div className={cn("space-y-4", className)}>
			<AdminFilters
				filters={type === "exercise" ? exerciseFilters : appFilters}
				values={filters}
				onValuesChange={handleFilterChange}
			/>

			{selectedIds.length > 0 && (
				<BulkActionBar
					selectedCount={selectedIds.length}
					actions={bulkActions}
					onClearSelection={() => setSelectedIds([])}
					visible={selectedIds.length > 0}
				/>
			)}

			<AdminDataTable
				columns={columnsWithActions}
				data={items}
				selectable
				selectedIds={selectedIds}
				onSelectionChange={handleSelectionChange}
				sort={sort}
				onSortChange={handleSortChange}
				pagination={currentPagination}
				onPaginationChange={handlePaginationChange}
			/>
		</div>
	);
}

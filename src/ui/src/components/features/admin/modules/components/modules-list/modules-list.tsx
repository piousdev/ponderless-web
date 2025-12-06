/**
 * ModulesList Component
 *
 * Displays a paginated, filterable list of modules in a data table.
 */

import {
	BookOpen,
	Check,
	GripVertical,
	MoreHorizontal,
	Package,
	Pencil,
	Plus,
	Power,
	PowerOff,
	Trash2,
	X,
} from "lucide-react";
import { useCallback, useState } from "react";
import { BulkActionBar } from "@/components/features/admin/bulk-action-bar";
import type { ColumnDef, PaginationState, SortState } from "@/components/features/admin/data-table";
import { AdminDataTable } from "@/components/features/admin/data-table";
import type { FilterDefinition, FilterValues } from "@/components/features/admin/filters";
import { AdminFilters } from "@/components/features/admin/filters";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useBatchModules, useDeleteModule, useModules, useUpdateModule } from "../../hooks";
import type { Module, ModuleFilters, PipelinePhase } from "../../modules.types";
import type { ModulesListProps } from "./modules-list.types";

/**
 * Pipeline phase badge configuration
 */
const phaseBadgeVariants: Record<
	PipelinePhase,
	{ label: string; variant: "default" | "secondary" | "outline" }
> = {
	generation: { label: "Generation", variant: "default" },
	analysis: { label: "Analysis", variant: "secondary" },
	execution: { label: "Execution", variant: "outline" },
};

/**
 * Filter definitions for module list
 */
const filterDefinitions: readonly FilterDefinition[] = [
	{
		id: "pipelinePhase",
		label: "Phase",
		type: "select",
		options: [
			{ value: "all", label: "All Phases" },
			{ value: "generation", label: "Generation" },
			{ value: "analysis", label: "Analysis" },
			{ value: "execution", label: "Execution" },
		],
		width: "140px",
	},
	{
		id: "active",
		label: "Status",
		type: "select",
		options: [
			{ value: "all", label: "All Status" },
			{ value: "true", label: "Active" },
			{ value: "false", label: "Inactive" },
		],
		width: "120px",
	},
];

/**
 * ModulesList component displays modules in a data table with filters and bulk actions.
 */
export function ModulesList({ onModuleSelect, onCreateClick }: ModulesListProps) {
	// State
	const [search, setSearch] = useState("");
	const [filterValues, setFilterValues] = useState<FilterValues>({});
	const [sort, setSort] = useState<SortState>({ column: "displayOrder", direction: "asc" });
	const [pagination, setPagination] = useState<PaginationState>({
		page: 1,
		pageSize: 20,
		total: 0,
	});
	const [selectedIds, setSelectedIds] = useState<readonly (string | number)[]>([]);

	// Build filters from state
	const filters: ModuleFilters = {
		search: search || undefined,
		pipelinePhase:
			filterValues.pipelinePhase && filterValues.pipelinePhase !== "all"
				? (filterValues.pipelinePhase as PipelinePhase)
				: undefined,
		active:
			filterValues.active === "true" ? true : filterValues.active === "false" ? false : undefined,
	};

	// Queries and mutations
	const { data, isLoading } = useModules(filters, {
		page: pagination.page,
		limit: pagination.pageSize,
		sortBy: sort.column,
		sortOrder: sort.direction,
	});
	const batchMutation = useBatchModules();
	const deleteMutation = useDeleteModule();
	const updateMutation = useUpdateModule();

	// Update pagination total when data changes
	if (data?.pagination && data.pagination.total !== pagination.total) {
		setPagination((prev) => ({ ...prev, total: data.pagination.total }));
	}

	// Handlers
	const handleClearFilters = useCallback(() => {
		setSearch("");
		setFilterValues({});
	}, []);

	const handleBulkActivate = useCallback(() => {
		if (selectedIds.length === 0) return;
		batchMutation.mutate(
			{
				action: "activate",
				ids: selectedIds as string[],
			},
			{
				onSuccess: () => setSelectedIds([]),
			}
		);
	}, [batchMutation, selectedIds]);

	const handleBulkDeactivate = useCallback(() => {
		if (selectedIds.length === 0) return;
		batchMutation.mutate(
			{
				action: "deactivate",
				ids: selectedIds as string[],
			},
			{
				onSuccess: () => setSelectedIds([]),
			}
		);
	}, [batchMutation, selectedIds]);

	const handleBulkDelete = useCallback(() => {
		if (selectedIds.length === 0) return;
		batchMutation.mutate(
			{
				action: "delete",
				ids: selectedIds as string[],
			},
			{
				onSuccess: () => setSelectedIds([]),
			}
		);
	}, [batchMutation, selectedIds]);

	const handleToggleActive = useCallback(
		(module: Module) => {
			updateMutation.mutate({
				moduleId: module.id,
				data: { active: !module.active },
			});
		},
		[updateMutation]
	);

	const handleDelete = useCallback(
		(moduleId: string) => {
			deleteMutation.mutate(moduleId);
		},
		[deleteMutation]
	);

	// Column definitions
	const columns: ColumnDef<Module>[] = [
		{
			id: "module",
			header: "Module",
			sortable: false,
			cell: (row) => (
				<div className="flex items-center gap-3">
					<div
						className="flex h-10 w-10 items-center justify-center rounded-lg text-lg"
						style={{ backgroundColor: row.color || "#e5e7eb" }}
					>
						{row.icon || "📚"}
					</div>
					<div className="flex flex-col">
						<span className="font-medium">{row.name}</span>
						<span className="text-xs text-muted-foreground">{row.slug}</span>
					</div>
				</div>
			),
		},
		{
			id: "pipelinePhase",
			header: "Phase",
			sortable: true,
			cell: (row) => {
				const config = phaseBadgeVariants[row.pipelinePhase];
				return <Badge variant={config.variant}>{config.label}</Badge>;
			},
		},
		{
			id: "totalExercises",
			header: "Exercises",
			sortable: true,
			cell: (row) => (
				<div className="flex items-center gap-1.5">
					<BookOpen className="h-4 w-4 text-muted-foreground" />
					<span>{row.totalExercises}</span>
				</div>
			),
		},
		{
			id: "displayOrder",
			header: "Order",
			sortable: true,
			hideOnMobile: true,
			cell: (row) => (
				<div className="flex items-center gap-1.5">
					<GripVertical className="h-4 w-4 text-muted-foreground" />
					<span>{row.displayOrder}</span>
				</div>
			),
		},
		{
			id: "status",
			header: "Status",
			sortable: false,
			cell: (row) => (
				<div className="flex items-center gap-2">
					{row.active ? (
						<Badge variant="outline" className="gap-1 border-green-200 bg-green-50 text-green-600">
							<Check className="h-3 w-3" />
							Active
						</Badge>
					) : (
						<Badge variant="outline" className="gap-1 border-gray-200 bg-gray-50 text-gray-500">
							<X className="h-3 w-3" />
							Inactive
						</Badge>
					)}
					{row.requiresSubscription && (
						<Badge variant="secondary" className="text-xs">
							Premium
						</Badge>
					)}
				</div>
			),
		},
		{
			id: "createdAt",
			header: "Created",
			sortable: true,
			hideOnMobile: true,
			cell: (row) => new Date(row.createdAt).toLocaleDateString(),
		},
		{
			id: "actions",
			header: "",
			sortable: false,
			align: "right" as const,
			cell: (row) => (
				<DropdownMenu>
					<DropdownMenuTrigger asChild>
						<Button variant="ghost" size="icon" className="h-8 w-8">
							<MoreHorizontal className="h-4 w-4" />
							<span className="sr-only">Open menu</span>
						</Button>
					</DropdownMenuTrigger>
					<DropdownMenuContent align="end">
						<DropdownMenuItem onClick={() => onModuleSelect?.(row)}>View Details</DropdownMenuItem>
						<DropdownMenuItem>
							<Pencil className="mr-2 h-4 w-4" />
							Edit Module
						</DropdownMenuItem>
						<DropdownMenuSeparator />
						<DropdownMenuItem onClick={() => handleToggleActive(row)}>
							{row.active ? (
								<>
									<PowerOff className="mr-2 h-4 w-4" />
									Deactivate
								</>
							) : (
								<>
									<Power className="mr-2 h-4 w-4" />
									Activate
								</>
							)}
						</DropdownMenuItem>
						<DropdownMenuItem className="text-destructive" onClick={() => handleDelete(row.id)}>
							<Trash2 className="mr-2 h-4 w-4" />
							Delete
						</DropdownMenuItem>
					</DropdownMenuContent>
				</DropdownMenu>
			),
		},
	];

	return (
		<div className="space-y-4">
			<AdminFilters
				filters={filterDefinitions}
				values={filterValues}
				onValuesChange={setFilterValues}
				showSearch
				searchPlaceholder="Search by name or slug..."
				searchValue={search}
				onSearchChange={setSearch}
				onClear={handleClearFilters}
				actions={
					<Button size="sm" onClick={onCreateClick}>
						<Plus className="mr-2 h-4 w-4" />
						Add Module
					</Button>
				}
				testId="modules-filters"
			/>

			<AdminDataTable
				data={data?.data ?? []}
				columns={columns}
				isLoading={isLoading}
				sort={sort}
				onSortChange={setSort}
				pagination={pagination}
				onPaginationChange={setPagination}
				selectable
				selectedIds={selectedIds}
				onSelectionChange={setSelectedIds}
				onRowClick={onModuleSelect}
				emptyState={
					<div className="py-8 text-center">
						<Package className="mx-auto h-12 w-12 text-muted-foreground/50" />
						<p className="mt-2 text-muted-foreground">No modules found</p>
					</div>
				}
				testId="modules-table"
			/>

			<BulkActionBar
				selectedCount={selectedIds.length}
				actions={[
					{
						id: "activate",
						label: "Activate",
						variant: "outline",
						onClick: handleBulkActivate,
						disabled: batchMutation.isPending,
						icon: <Power className="mr-1 h-4 w-4" />,
					},
					{
						id: "deactivate",
						label: "Deactivate",
						variant: "outline",
						onClick: handleBulkDeactivate,
						disabled: batchMutation.isPending,
						icon: <PowerOff className="mr-1 h-4 w-4" />,
					},
					{
						id: "delete",
						label: "Delete",
						variant: "destructive",
						onClick: handleBulkDelete,
						disabled: batchMutation.isPending,
						icon: <Trash2 className="mr-1 h-4 w-4" />,
					},
				]}
				onClearSelection={() => setSelectedIds([])}
				testId="modules-bulk-actions"
			/>
		</div>
	);
}

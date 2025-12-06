/**
 * AITemplatesList Component
 *
 * Displays a list of AI templates with filtering and actions
 */

import { Bot, Check, MoreHorizontal, Pencil, Plus, Trash2 } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { AdminDataTable, AdminEmptyState, AdminFilters } from "@/components/features/admin";
import type { ColumnDef, PaginationState, SortState } from "@/components/features/admin/data-table";
import type { FilterDefinition } from "@/components/features/admin/filters";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { AITemplate, AITemplateFilters, AITemplatesListProps } from "../../ai-templates.types";
import { EXERCISE_TYPES } from "../../ai-templates.types";
import { useAITemplates } from "../../hooks";
import { AITemplateDeleteDialog } from "../ai-template-delete-dialog";
import { AITemplateFormDialog } from "../ai-template-form-dialog";

type FilterValues = Record<string, string | undefined>;

const filterDefinitions: readonly FilterDefinition[] = [
	{
		id: "exerciseType",
		label: "Exercise Type",
		type: "select",
		options: [
			{ value: "all", label: "All Types" },
			...EXERCISE_TYPES.map((type) => ({
				value: type,
				label: type.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
			})),
		],
	},
	{
		id: "includeInactive",
		label: "Status",
		type: "select",
		options: [
			{ value: "false", label: "Active Only" },
			{ value: "true", label: "Include Inactive" },
		],
	},
];

export function AITemplatesList({ onTemplateSelect }: AITemplatesListProps) {
	// State
	const [filterValues, setFilterValues] = useState<FilterValues>({});
	const [sort, setSort] = useState<SortState>({ column: "name", direction: "asc" });
	const [pagination, setPagination] = useState<PaginationState>({
		page: 1,
		pageSize: 20,
		total: 0,
	});

	// Dialog state
	const [formDialogOpen, setFormDialogOpen] = useState(false);
	const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
	const [selectedTemplate, setSelectedTemplate] = useState<AITemplate | null>(null);

	// Compute filters
	const filters: AITemplateFilters = useMemo(
		() => ({
			exerciseType:
				filterValues.exerciseType && filterValues.exerciseType !== "all"
					? (filterValues.exerciseType as AITemplateFilters["exerciseType"])
					: undefined,
			includeInactive: filterValues.includeInactive === "true",
		}),
		[filterValues.exerciseType, filterValues.includeInactive]
	);

	// Data fetching
	const { data, isLoading } = useAITemplates(filters, {
		page: pagination.page,
		limit: pagination.pageSize,
	});

	// Sync pagination total
	if (data?.pagination && data.pagination.total !== pagination.total) {
		setPagination((prev) => ({ ...prev, total: data.pagination.total }));
	}

	// Handlers
	const handleClearFilters = useCallback(() => {
		setFilterValues({});
	}, []);

	const handleCreate = useCallback(() => {
		setSelectedTemplate(null);
		setFormDialogOpen(true);
	}, []);

	const handleEdit = useCallback((template: AITemplate) => {
		setSelectedTemplate(template);
		setFormDialogOpen(true);
	}, []);

	const handleDelete = useCallback((template: AITemplate) => {
		setSelectedTemplate(template);
		setDeleteDialogOpen(true);
	}, []);

	const handleFormSuccess = useCallback(() => {
		setFormDialogOpen(false);
		setSelectedTemplate(null);
	}, []);

	const handleDeleteSuccess = useCallback(() => {
		setDeleteDialogOpen(false);
		setSelectedTemplate(null);
	}, []);

	// Column definitions
	const columns: ColumnDef<AITemplate>[] = useMemo(
		() => [
			{
				id: "name",
				header: "Template",
				sortable: true,
				cell: (row) => (
					<div className="flex items-center gap-3">
						<div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10">
							<Bot className="h-4 w-4 text-primary" />
						</div>
						<div className="min-w-0">
							<div className="flex items-center gap-2">
								<span className="font-medium truncate">{row.name}</span>
								{row.isDefault && (
									<Badge variant="secondary" className="shrink-0">
										<Check className="mr-1 h-3 w-3" />
										Default
									</Badge>
								)}
							</div>
							{row.description && (
								<p className="text-xs text-muted-foreground truncate max-w-[300px]">
									{row.description}
								</p>
							)}
						</div>
					</div>
				),
			},
			{
				id: "exerciseType",
				header: "Type",
				sortable: true,
				cell: (row) =>
					row.exerciseType ? (
						<Badge variant="outline">
							{row.exerciseType.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())}
						</Badge>
					) : (
						<span className="text-muted-foreground text-sm">Generic</span>
					),
			},
			{
				id: "model",
				header: "Model",
				sortable: false,
				cell: (row) => <span className="text-sm font-mono">{row.model}</span>,
			},
			{
				id: "usageCount",
				header: "Used By",
				sortable: false,
				align: "center",
				cell: (row) => (
					<span className="text-sm text-muted-foreground">
						{row.usageCount} exercise{row.usageCount !== 1 ? "s" : ""}
					</span>
				),
			},
			{
				id: "active",
				header: "Status",
				sortable: false,
				cell: (row) => (
					<Badge variant={row.active ? "default" : "secondary"}>
						{row.active ? "Active" : "Inactive"}
					</Badge>
				),
			},
			{
				id: "actions",
				header: "",
				sortable: false,
				align: "right",
				cell: (row) => (
					<DropdownMenu>
						<DropdownMenuTrigger asChild>
							<Button variant="ghost" size="icon" className="h-8 w-8">
								<MoreHorizontal className="h-4 w-4" />
								<span className="sr-only">Open menu</span>
							</Button>
						</DropdownMenuTrigger>
						<DropdownMenuContent align="end">
							<DropdownMenuItem onClick={() => onTemplateSelect?.(row)}>
								View Details
							</DropdownMenuItem>
							<DropdownMenuItem onClick={() => handleEdit(row)}>
								<Pencil className="mr-2 h-4 w-4" />
								Edit
							</DropdownMenuItem>
							<DropdownMenuSeparator />
							<DropdownMenuItem
								onClick={() => handleDelete(row)}
								className="text-destructive focus:text-destructive"
							>
								<Trash2 className="mr-2 h-4 w-4" />
								Delete
							</DropdownMenuItem>
						</DropdownMenuContent>
					</DropdownMenu>
				),
			},
		],
		[onTemplateSelect, handleEdit, handleDelete]
	);

	return (
		<>
			<div className="space-y-4">
				{/* Filters */}
				<AdminFilters
					filters={filterDefinitions}
					values={filterValues}
					onValuesChange={setFilterValues}
					onClear={handleClearFilters}
					actions={
						<Button size="sm" onClick={handleCreate}>
							<Plus className="mr-2 h-4 w-4" />
							New Template
						</Button>
					}
				/>

				{/* Data Table */}
				<AdminDataTable
					data={data?.templates ?? []}
					columns={columns}
					isLoading={isLoading}
					sort={sort}
					onSortChange={setSort}
					pagination={pagination}
					onPaginationChange={setPagination}
					onRowClick={onTemplateSelect}
					emptyState={
						<AdminEmptyState
							icon={Bot}
							title="No AI templates found"
							description="Create your first AI template to customize exercise evaluation."
							action={
								<Button onClick={handleCreate}>
									<Plus className="mr-2 h-4 w-4" />
									Create Template
								</Button>
							}
						/>
					}
					testId="ai-templates-table"
				/>
			</div>

			{/* Form Dialog */}
			<AITemplateFormDialog
				template={selectedTemplate}
				open={formDialogOpen}
				onOpenChange={setFormDialogOpen}
				onSuccess={handleFormSuccess}
			/>

			{/* Delete Dialog */}
			<AITemplateDeleteDialog
				template={selectedTemplate}
				open={deleteDialogOpen}
				onOpenChange={setDeleteDialogOpen}
				onSuccess={handleDeleteSuccess}
			/>
		</>
	);
}

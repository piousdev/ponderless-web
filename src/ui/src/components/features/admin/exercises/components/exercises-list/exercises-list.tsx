/**
 * ExercisesList - Admin exercises data table with filters and bulk actions
 */

import { BookOpen, Check, Copy, Eye, MoreHorizontal, Pencil, Send, Trash2, X } from "lucide-react";
import { useCallback, useState } from "react";
import { AdminDataTable, AdminFilters, BulkActionBar } from "@/components/features/admin";
import type { ColumnDef, PaginationState, SortState } from "@/components/features/admin/data-table";
import type { FilterValues } from "@/components/features/admin/filters";
import { useModules } from "@/components/features/admin/modules";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type {
	BatchOperation,
	Difficulty,
	Exercise,
	ExerciseFilters,
	ExerciseType,
} from "../../exercises.types";
import {
	useBatchExercises,
	useDeleteExercise,
	useDuplicateExercise,
	useExercises,
	usePublishExercise,
} from "../../hooks";

/**
 * Props for ExercisesList component
 */
interface ExercisesListProps {
	readonly onEditExercise?: (exercise: Exercise) => void;
}

/**
 * Exercise type display labels
 */
const exerciseTypeLabels: Record<ExerciseType, string> = {
	multiple_choice: "Multiple Choice",
	matching: "Matching",
	ranking: "Ranking",
	timed_decision: "Timed Decision",
	open_ended: "Open Ended",
	causal_analysis: "Causal Analysis",
	guided_analysis: "Guided Analysis",
	scenario: "Scenario",
};

/**
 * Difficulty badge variants
 */
const difficultyVariants: Record<Difficulty, "default" | "secondary" | "destructive" | "outline"> =
	{
		easy: "outline",
		medium: "secondary",
		hard: "destructive",
	};

/**
 * ExercisesList component
 */
export function ExercisesList({ onEditExercise }: ExercisesListProps) {
	const [filters, setFilters] = useState<ExerciseFilters>({
		includeInactive: true,
	});
	const [filterValues, setFilterValues] = useState<FilterValues>({});
	const [search, setSearch] = useState("");
	const [sort, setSort] = useState<SortState>({ column: "level", direction: "asc" });
	const [pagination, setPagination] = useState<PaginationState>({
		page: 1,
		pageSize: 20,
		total: 0,
	});
	const [selectedIds, setSelectedIds] = useState<string[]>([]);

	// Fetch data
	const { data: exercisesData, isLoading: exercisesLoading } = useExercises(filters, {
		page: pagination.page,
		limit: pagination.pageSize,
	});
	const { data: modulesData } = useModules({}, { page: 1, limit: 100 });

	// Mutations
	const deleteMutation = useDeleteExercise();
	const duplicateMutation = useDuplicateExercise();
	const publishMutation = usePublishExercise();
	const batchMutation = useBatchExercises();

	const exercises = exercisesData?.exercises ?? [];
	const modules = modulesData?.data ?? [];

	// Update pagination total when data changes
	if (exercisesData?.pagination && exercisesData.pagination.total !== pagination.total) {
		setPagination((prev) => ({ ...prev, total: exercisesData.pagination.total }));
	}

	// Filter exercises by search term (client-side for now)
	const filteredExercises = search
		? exercises.filter(
				(e) =>
					e.title.toLowerCase().includes(search.toLowerCase()) ||
					e.slug.toLowerCase().includes(search.toLowerCase())
			)
		: exercises;

	// Handle filter changes
	const handleFilterValuesChange = useCallback((values: FilterValues) => {
		setFilterValues(values);
		const moduleVal = values.module === "all" ? undefined : values.module;
		const typeVal = values.type === "all" ? undefined : (values.type as ExerciseType);
		const difficultyVal =
			values.difficulty === "all" ? undefined : (values.difficulty as Difficulty);
		const statusVal = values.status === "all" ? undefined : values.status;
		setFilters({
			moduleId: moduleVal || undefined,
			type: typeVal || undefined,
			difficulty: difficultyVal || undefined,
			includeInactive: statusVal !== "active",
		});
	}, []);

	// Handle bulk action
	const handleBulkAction = (operation: BatchOperation, targetModuleId?: string) => {
		if (selectedIds.length === 0) return;

		batchMutation.mutate(
			{
				exerciseIds: selectedIds,
				operation,
				targetModuleId,
			},
			{
				onSuccess: () => {
					setSelectedIds([]);
				},
			}
		);
	};

	// Handle single exercise delete
	const handleDelete = (exerciseId: string) => {
		if (!confirm("Are you sure you want to delete this exercise?")) return;
		deleteMutation.mutate({ exerciseId });
	};

	// Handle duplicate
	const handleDuplicate = (exerciseId: string) => {
		duplicateMutation.mutate(exerciseId);
	};

	// Handle publish
	const handlePublish = (exerciseId: string) => {
		publishMutation.mutate(exerciseId);
	};

	// Handle selection change
	const handleSelectionChange = useCallback((ids: readonly (string | number)[]) => {
		setSelectedIds(ids.map(String));
	}, []);

	// Filter definitions
	const moduleOptions = [
		{ label: "All Modules", value: "all" },
		...modules.map((m) => ({ label: m.name, value: m.id })),
	];

	const typeOptions = [
		{ label: "All Types", value: "all" },
		{ label: "Multiple Choice", value: "multiple_choice" },
		{ label: "Matching", value: "matching" },
		{ label: "Ranking", value: "ranking" },
		{ label: "Timed Decision", value: "timed_decision" },
		{ label: "Open Ended", value: "open_ended" },
		{ label: "Causal Analysis", value: "causal_analysis" },
		{ label: "Guided Analysis", value: "guided_analysis" },
	];

	const difficultyOptions = [
		{ label: "All Difficulties", value: "all" },
		{ label: "Easy", value: "easy" },
		{ label: "Medium", value: "medium" },
		{ label: "Hard", value: "hard" },
	];

	const statusOptions = [
		{ label: "All Statuses", value: "all" },
		{ label: "Active Only", value: "active" },
		{ label: "Inactive Only", value: "inactive" },
	];

	// Columns definition
	const columns: ColumnDef<Exercise>[] = [
		{
			id: "title",
			header: "Exercise",
			sortable: true,
			cell: (row) => (
				<div className="flex flex-col">
					<a
						href={`/admin/exercises/${row.id}`}
						className="font-medium hover:text-primary hover:underline"
					>
						{row.title}
					</a>
					<span className="text-xs text-muted-foreground">{row.slug}</span>
				</div>
			),
		},
		{
			id: "moduleName",
			header: "Module",
			sortable: true,
			cell: (row) => (
				<Badge variant="outline" className="font-normal">
					{row.moduleName}
				</Badge>
			),
		},
		{
			id: "exerciseType",
			header: "Type",
			sortable: true,
			cell: (row) => <span className="text-sm">{exerciseTypeLabels[row.exerciseType]}</span>,
		},
		{
			id: "level",
			header: "Level",
			sortable: true,
			cell: (row) => <span>Lv. {row.level}</span>,
		},
		{
			id: "difficulty",
			header: "Difficulty",
			sortable: true,
			cell: (row) => (
				<Badge variant={difficultyVariants[row.difficulty]} className="capitalize">
					{row.difficulty}
				</Badge>
			),
		},
		{
			id: "status",
			header: "Status",
			sortable: false,
			cell: (row) =>
				row.active ? (
					<Badge variant="outline" className="gap-1 border-green-200 bg-green-50 text-green-600">
						<Check className="h-3 w-3" />
						Active
					</Badge>
				) : (
					<Badge variant="outline" className="gap-1 border-gray-200 bg-gray-50 text-gray-500">
						<X className="h-3 w-3" />
						Inactive
					</Badge>
				),
		},
		{
			id: "completionCount",
			header: "Completions",
			sortable: true,
			hideOnMobile: true,
			cell: (row) => row.completionCount.toLocaleString(),
		},
		{
			id: "averageScore",
			header: "Avg Score",
			sortable: true,
			hideOnMobile: true,
			cell: (row) => (row.averageScore ? `${row.averageScore.toFixed(1)}%` : "—"),
		},
		{
			id: "actions",
			header: "",
			sortable: false,
			cell: (row) => (
				<DropdownMenu>
					<DropdownMenuTrigger asChild>
						<Button variant="ghost" size="icon" className="h-8 w-8">
							<MoreHorizontal className="h-4 w-4" />
							<span className="sr-only">Actions</span>
						</Button>
					</DropdownMenuTrigger>
					<DropdownMenuContent align="end">
						<DropdownMenuItem asChild>
							<a href={`/admin/exercises/${row.id}`} className="flex items-center gap-2">
								<Eye className="h-4 w-4" />
								View Details
							</a>
						</DropdownMenuItem>
						<DropdownMenuItem
							onClick={() => onEditExercise?.(row)}
							className="flex items-center gap-2"
						>
							<Pencil className="h-4 w-4" />
							Edit
						</DropdownMenuItem>
						<DropdownMenuItem
							onClick={() => handleDuplicate(row.id)}
							className="flex items-center gap-2"
						>
							<Copy className="h-4 w-4" />
							Duplicate
						</DropdownMenuItem>
						{!row.publishedAt && (
							<DropdownMenuItem
								onClick={() => handlePublish(row.id)}
								className="flex items-center gap-2"
							>
								<Send className="h-4 w-4" />
								Publish
							</DropdownMenuItem>
						)}
						<DropdownMenuSeparator />
						<DropdownMenuItem
							onClick={() => handleDelete(row.id)}
							className="flex items-center gap-2 text-destructive"
						>
							<Trash2 className="h-4 w-4" />
							Delete
						</DropdownMenuItem>
					</DropdownMenuContent>
				</DropdownMenu>
			),
		},
	];

	// Bulk actions
	const bulkActions = [
		{
			id: "activate",
			label: "Activate",
			onClick: () => handleBulkAction("activate"),
		},
		{
			id: "deactivate",
			label: "Deactivate",
			onClick: () => handleBulkAction("deactivate"),
		},
		{
			id: "delete",
			label: "Delete",
			variant: "destructive" as const,
			onClick: () => handleBulkAction("delete"),
		},
	];

	return (
		<div className="space-y-4">
			{/* Filters */}
			<AdminFilters
				showSearch
				searchValue={search}
				onSearchChange={setSearch}
				searchPlaceholder="Search exercises..."
				values={filterValues}
				onValuesChange={handleFilterValuesChange}
				filters={[
					{
						id: "module",
						label: "Module",
						type: "select",
						options: moduleOptions,
					},
					{
						id: "type",
						label: "Type",
						type: "select",
						options: typeOptions,
					},
					{
						id: "difficulty",
						label: "Difficulty",
						type: "select",
						options: difficultyOptions,
					},
					{
						id: "status",
						label: "Status",
						type: "select",
						options: statusOptions,
					},
				]}
				testId="exercises-filters"
			/>

			{/* Bulk Actions */}
			{selectedIds.length > 0 && (
				<BulkActionBar
					selectedCount={selectedIds.length}
					onClearSelection={() => setSelectedIds([])}
					actions={bulkActions}
					testId="exercises-bulk-actions"
				/>
			)}

			{/* Data Table */}
			<AdminDataTable
				data={filteredExercises}
				columns={columns}
				isLoading={exercisesLoading}
				sort={sort}
				onSortChange={setSort}
				pagination={pagination}
				onPaginationChange={setPagination}
				selectable
				selectedIds={selectedIds}
				onSelectionChange={handleSelectionChange}
				emptyState={
					<div className="py-8 text-center">
						<BookOpen className="mx-auto h-12 w-12 text-muted-foreground/50" />
						<p className="mt-2 text-muted-foreground">No exercises found</p>
					</div>
				}
				testId="exercises-table"
			/>
		</div>
	);
}

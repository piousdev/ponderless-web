/**
 * ModuleDetailContent - Module detail page content
 *
 * Displays module details, statistics, and linked exercises.
 */

import {
	ArrowLeft,
	BarChart3,
	BookOpen,
	Calendar,
	Check,
	Clock,
	Pencil,
	Target,
	Trash2,
	X,
} from "lucide-react";
import { useState } from "react";
import { AdminDataTable, AdminPageHeader, AdminStatCard } from "@/components/features/admin";
import type { ColumnDef, PaginationState, SortState } from "@/components/features/admin/data-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { QueryProvider } from "@/lib/query";
import { ModuleFormDialog } from "./components";
import { useDeleteModule, useModule, useModuleExercises } from "./hooks";
import type { ModuleDetailProps, ModuleExercise, PipelinePhase } from "./modules.types";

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
 * Inner content component with hooks
 */
function ModuleDetailInner({ moduleId }: ModuleDetailProps) {
	const [editDialogOpen, setEditDialogOpen] = useState(false);
	const [sort, setSort] = useState<SortState>({ column: "level", direction: "asc" });
	const [pagination, setPagination] = useState<PaginationState>({
		page: 1,
		pageSize: 10,
		total: 0,
	});

	const { data: moduleData, isLoading: moduleLoading } = useModule(moduleId);
	const { data: exercisesData, isLoading: exercisesLoading } = useModuleExercises(moduleId, {
		page: pagination.page,
		limit: pagination.pageSize,
	});
	const deleteMutation = useDeleteModule();

	const module = moduleData?.data;
	const exercises = exercisesData?.data ?? [];

	// Update pagination total
	if (exercisesData?.pagination && exercisesData.pagination.total !== pagination.total) {
		setPagination((prev) => ({ ...prev, total: exercisesData.pagination.total }));
	}

	const handleDelete = () => {
		if (!module) return;
		if (
			!confirm(
				"Are you sure you want to delete this module? This will deactivate all linked exercises."
			)
		) {
			return;
		}
		deleteMutation.mutate(module.id, {
			onSuccess: () => {
				window.location.href = "/admin/modules";
			},
		});
	};

	// Exercise columns
	const exerciseColumns: ColumnDef<ModuleExercise>[] = [
		{
			id: "title",
			header: "Exercise",
			sortable: true,
			cell: (row) => (
				<div className="flex flex-col">
					<span className="font-medium">{row.title}</span>
					<span className="text-xs text-muted-foreground">{row.slug}</span>
				</div>
			),
		},
		{
			id: "exerciseType",
			header: "Type",
			sortable: true,
			cell: (row) => (
				<Badge variant="outline" className="capitalize">
					{row.exerciseType.replace(/_/g, " ")}
				</Badge>
			),
		},
		{
			id: "level",
			header: "Level",
			sortable: true,
			cell: (row) => <span>Level {row.level}</span>,
		},
		{
			id: "difficulty",
			header: "Difficulty",
			sortable: true,
			cell: (row) => (
				<Badge
					variant={
						row.difficulty === "hard"
							? "destructive"
							: row.difficulty === "medium"
								? "secondary"
								: "outline"
					}
					className="capitalize"
				>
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
	];

	if (moduleLoading) {
		return (
			<div className="space-y-6">
				<Skeleton className="h-8 w-64" />
				<div className="grid gap-4 md:grid-cols-4">
					{[1, 2, 3, 4].map((i) => (
						<Skeleton key={i} className="h-32" />
					))}
				</div>
				<Skeleton className="h-64" />
			</div>
		);
	}

	if (!module) {
		return (
			<div className="text-center py-12">
				<p className="text-muted-foreground">Module not found</p>
				<Button
					variant="outline"
					className="mt-4"
					onClick={() => {
						window.location.href = "/admin/modules";
					}}
				>
					<ArrowLeft className="mr-2 h-4 w-4" />
					Back to Modules
				</Button>
			</div>
		);
	}

	const phaseConfig = phaseBadgeVariants[module.pipelinePhase];

	return (
		<div className="space-y-6">
			<AdminPageHeader
				title={module.name}
				description={module.shortDescription || module.description}
				breadcrumbs={[
					{ label: "Admin", href: "/admin" },
					{ label: "Modules", href: "/admin/modules" },
					{ label: module.name },
				]}
				actions={
					<div className="flex gap-2">
						<Button variant="outline" onClick={() => setEditDialogOpen(true)}>
							<Pencil className="mr-2 h-4 w-4" />
							Edit
						</Button>
						<Button
							variant="destructive"
							onClick={handleDelete}
							disabled={deleteMutation.isPending}
						>
							<Trash2 className="mr-2 h-4 w-4" />
							Delete
						</Button>
					</div>
				}
				testId="module-detail-header"
			/>

			{/* Module Info Card */}
			<Card>
				<CardHeader>
					<div className="flex items-center gap-4">
						<div
							className="flex h-14 w-14 items-center justify-center rounded-xl text-2xl"
							style={{ backgroundColor: module.color || "#e5e7eb" }}
						>
							{module.icon || "📚"}
						</div>
						<div>
							<CardTitle className="flex items-center gap-2">
								{module.name}
								{module.active ? (
									<Badge variant="outline" className="border-green-200 bg-green-50 text-green-600">
										Active
									</Badge>
								) : (
									<Badge variant="outline" className="border-gray-200 bg-gray-50 text-gray-500">
										Inactive
									</Badge>
								)}
								{module.requiresSubscription && <Badge variant="secondary">Premium</Badge>}
							</CardTitle>
							<CardDescription className="flex items-center gap-3 mt-1">
								<Badge variant={phaseConfig.variant}>{phaseConfig.label}</Badge>
								<span className="text-muted-foreground">•</span>
								<span>Slug: {module.slug}</span>
							</CardDescription>
						</div>
					</div>
				</CardHeader>
				<CardContent>
					<p className="text-muted-foreground">{module.description}</p>

					{module.learningObjectives && module.learningObjectives.length > 0 && (
						<div className="mt-4">
							<h4 className="font-medium mb-2">Learning Objectives</h4>
							<ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground">
								{module.learningObjectives.map((objective) => (
									<li key={objective}>{objective}</li>
								))}
							</ul>
						</div>
					)}
				</CardContent>
			</Card>

			{/* Stats */}
			<div className="grid gap-4 md:grid-cols-4">
				<AdminStatCard
					label="Total Exercises"
					value={module.stats.exerciseCount}
					icon={BookOpen}
					testId="stat-exercises"
				/>
				<AdminStatCard
					label="Active Exercises"
					value={module.stats.activeExerciseCount}
					icon={Target}
					testId="stat-active-exercises"
				/>
				<AdminStatCard
					label="Total Attempts"
					value={module.stats.totalAttempts.toLocaleString()}
					icon={BarChart3}
					testId="stat-attempts"
				/>
				<AdminStatCard
					label="Avg Score"
					value={module.stats.averageScore ? `${module.stats.averageScore}%` : "—"}
					icon={Target}
					testId="stat-avg-score"
				/>
			</div>

			{/* Meta info */}
			<div className="flex flex-wrap gap-6 text-sm text-muted-foreground">
				<div className="flex items-center gap-2">
					<Clock className="h-4 w-4" />
					<span>Est. duration: {module.estimatedDurationMinutes} min</span>
				</div>
				<div className="flex items-center gap-2">
					<Calendar className="h-4 w-4" />
					<span>Created: {new Date(module.createdAt).toLocaleDateString()}</span>
				</div>
				<div className="flex items-center gap-2">
					<Calendar className="h-4 w-4" />
					<span>Updated: {new Date(module.updatedAt).toLocaleDateString()}</span>
				</div>
			</div>

			{/* Exercises Table */}
			<Card>
				<CardHeader>
					<CardTitle className="flex items-center gap-2">
						<BookOpen className="h-5 w-5" />
						Exercises
					</CardTitle>
					<CardDescription>
						{module.stats.exerciseCount} exercise{module.stats.exerciseCount !== 1 ? "s" : ""} in
						this module
					</CardDescription>
				</CardHeader>
				<CardContent>
					<AdminDataTable
						data={exercises}
						columns={exerciseColumns}
						isLoading={exercisesLoading}
						sort={sort}
						onSortChange={setSort}
						pagination={pagination}
						onPaginationChange={setPagination}
						emptyState={
							<div className="py-8 text-center">
								<BookOpen className="mx-auto h-12 w-12 text-muted-foreground/50" />
								<p className="mt-2 text-muted-foreground">No exercises in this module</p>
							</div>
						}
						testId="module-exercises-table"
					/>
				</CardContent>
			</Card>

			{/* Edit Dialog */}
			<ModuleFormDialog open={editDialogOpen} onOpenChange={setEditDialogOpen} module={module} />
		</div>
	);
}

/**
 * ModuleDetailContent component - Wraps content in QueryProvider
 */
export function ModuleDetailContent({ moduleId }: ModuleDetailProps) {
	return (
		<QueryProvider>
			<ModuleDetailInner moduleId={moduleId} />
		</QueryProvider>
	);
}

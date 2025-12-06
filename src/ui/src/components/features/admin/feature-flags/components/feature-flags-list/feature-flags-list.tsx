/**
 * FeatureFlagsList Component
 *
 * Displays a list of feature flags with toggles and actions
 */

import { AlertTriangle, Flag, MoreHorizontal, Pencil, Plus, Trash2 } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { AdminDataTable, AdminEmptyState } from "@/components/features/admin";
import type { ColumnDef, SortState } from "@/components/features/admin/data-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Switch } from "@/components/ui/switch";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import type { FeatureFlag, FeatureFlagsListProps } from "../../feature-flags.types";
import { useFeatureFlags, useToggleFeatureFlag } from "../../hooks";
import { FeatureFlagDeleteDialog } from "../feature-flag-delete-dialog";
import { FeatureFlagFormDialog } from "../feature-flag-form-dialog";

export function FeatureFlagsList({ onFlagSelect }: FeatureFlagsListProps) {
	// State
	const [sort, setSort] = useState<SortState>({ column: "key", direction: "asc" });

	// Dialog state
	const [formDialogOpen, setFormDialogOpen] = useState(false);
	const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
	const [selectedFlag, setSelectedFlag] = useState<FeatureFlag | null>(null);

	// Data fetching
	const { data, isLoading } = useFeatureFlags();
	const toggleMutation = useToggleFeatureFlag();

	// Handlers
	const handleCreate = useCallback(() => {
		setSelectedFlag(null);
		setFormDialogOpen(true);
	}, []);

	const handleEdit = useCallback((flag: FeatureFlag) => {
		setSelectedFlag(flag);
		setFormDialogOpen(true);
	}, []);

	const handleDelete = useCallback((flag: FeatureFlag) => {
		setSelectedFlag(flag);
		setDeleteDialogOpen(true);
	}, []);

	const handleFormSuccess = useCallback(() => {
		setFormDialogOpen(false);
		setSelectedFlag(null);
	}, []);

	const handleDeleteSuccess = useCallback(() => {
		setDeleteDialogOpen(false);
		setSelectedFlag(null);
	}, []);

	const handleToggle = useCallback(
		(flag: FeatureFlag, enabled: boolean) => {
			toggleMutation.mutate({ key: flag.key, enabled });
		},
		[toggleMutation]
	);

	// Format targeting rules for display
	const formatTargetingRules = useCallback((flag: FeatureFlag) => {
		const rules = flag.targetingRules;
		if (!rules) return null;

		const parts: string[] = [];

		if (rules.percentage !== undefined) {
			parts.push(`${rules.percentage}% rollout`);
		}
		if (rules.userIds && rules.userIds.length > 0) {
			parts.push(`${rules.userIds.length} users`);
		}
		if (rules.subscriptionPlans && rules.subscriptionPlans.length > 0) {
			parts.push(`${rules.subscriptionPlans.length} plans`);
		}
		if (rules.countries && rules.countries.length > 0) {
			parts.push(`${rules.countries.length} countries`);
		}

		return parts.length > 0 ? parts.join(", ") : null;
	}, []);

	// Column definitions
	const columns: ColumnDef<FeatureFlag>[] = useMemo(
		() => [
			{
				id: "enabled",
				header: "Status",
				sortable: false,
				cell: (row) => (
					<Switch
						checked={row.enabled}
						onCheckedChange={(checked) => handleToggle(row, checked)}
						disabled={toggleMutation.isPending}
						aria-label={`Toggle ${row.name}`}
					/>
				),
			},
			{
				id: "key",
				header: "Flag",
				sortable: true,
				cell: (row) => (
					<div className="flex items-center gap-3">
						<div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10">
							<Flag className="h-4 w-4 text-primary" />
						</div>
						<div className="min-w-0">
							<div className="flex items-center gap-2">
								<span className="font-medium truncate">{row.name}</span>
								{row.meta?.isStale && (
									<TooltipProvider>
										<Tooltip>
											<TooltipTrigger asChild>
												<AlertTriangle className="h-4 w-4 text-amber-500 shrink-0" />
											</TooltipTrigger>
											<TooltipContent>
												<p>{row.meta.staleWarning}</p>
											</TooltipContent>
										</Tooltip>
									</TooltipProvider>
								)}
							</div>
							<p className="text-xs text-muted-foreground font-mono">{row.key}</p>
						</div>
					</div>
				),
			},
			{
				id: "description",
				header: "Description",
				sortable: false,
				cell: (row) =>
					row.description ? (
						<span className="text-sm text-muted-foreground truncate max-w-[200px] block">
							{row.description}
						</span>
					) : (
						<span className="text-sm text-muted-foreground italic">No description</span>
					),
			},
			{
				id: "targeting",
				header: "Targeting",
				sortable: false,
				cell: (row) => {
					const targeting = formatTargetingRules(row);
					return targeting ? (
						<Badge variant="outline" className="text-xs">
							{targeting}
						</Badge>
					) : (
						<span className="text-sm text-muted-foreground">Global</span>
					);
				},
			},
			{
				id: "age",
				header: "Age",
				sortable: false,
				align: "center",
				cell: (row) => (
					<span className="text-sm text-muted-foreground">{row.meta?.ageInDays ?? 0} days</span>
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
							<DropdownMenuItem onClick={() => onFlagSelect?.(row)}>View Details</DropdownMenuItem>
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
		[
			onFlagSelect,
			handleEdit,
			handleDelete,
			handleToggle,
			toggleMutation.isPending,
			formatTargetingRules,
		]
	);

	return (
		<>
			<div className="space-y-4">
				{/* Header with Create Button */}
				<div className="flex justify-end">
					<Button size="sm" onClick={handleCreate}>
						<Plus className="mr-2 h-4 w-4" />
						New Flag
					</Button>
				</div>

				{/* Summary Stats */}
				{data?.summary && (
					<div className="flex gap-4 text-sm">
						<div className="flex items-center gap-2">
							<span className="text-muted-foreground">Total:</span>
							<Badge variant="secondary">{data.summary.total}</Badge>
						</div>
						<div className="flex items-center gap-2">
							<span className="text-muted-foreground">Enabled:</span>
							<Badge variant="default">{data.summary.enabled}</Badge>
						</div>
						<div className="flex items-center gap-2">
							<span className="text-muted-foreground">Disabled:</span>
							<Badge variant="secondary">{data.summary.disabled}</Badge>
						</div>
						{data.summary.stale > 0 && (
							<div className="flex items-center gap-2">
								<span className="text-muted-foreground">Stale:</span>
								<Badge variant="outline" className="text-amber-600">
									{data.summary.stale}
								</Badge>
							</div>
						)}
					</div>
				)}

				{/* Data Table */}
				<AdminDataTable
					data={data?.data ?? []}
					columns={columns}
					isLoading={isLoading}
					sort={sort}
					onSortChange={setSort}
					onRowClick={onFlagSelect}
					emptyState={
						<AdminEmptyState
							icon={Flag}
							title="No feature flags found"
							description="Create your first feature flag to control feature rollouts."
							action={
								<Button onClick={handleCreate}>
									<Plus className="mr-2 h-4 w-4" />
									Create Flag
								</Button>
							}
						/>
					}
					testId="feature-flags-table"
				/>
			</div>

			{/* Form Dialog */}
			<FeatureFlagFormDialog
				flag={selectedFlag}
				open={formDialogOpen}
				onOpenChange={setFormDialogOpen}
				onSuccess={handleFormSuccess}
			/>

			{/* Delete Dialog */}
			<FeatureFlagDeleteDialog
				flag={selectedFlag}
				open={deleteDialogOpen}
				onOpenChange={setDeleteDialogOpen}
				onSuccess={handleDeleteSuccess}
			/>
		</>
	);
}

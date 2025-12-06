/**
 * UsersList Component
 *
 * Displays a paginated, filterable list of users in a data table.
 */

import { Ban, Download, MoreHorizontal, Shield, ShieldAlert, UserCheck, UserX } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { BulkActionBar } from "@/components/features/admin/bulk-action-bar";
import type { ColumnDef, PaginationState, SortState } from "@/components/features/admin/data-table";
import { AdminDataTable } from "@/components/features/admin/data-table";
import type { FilterDefinition, FilterValues } from "@/components/features/admin/filters";
import { AdminFilters } from "@/components/features/admin/filters";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useBatchAction, useExportUsers, useUnbanUser, useUsers } from "../../hooks";
import type { User, UserFilters, UserRole, UserStatus } from "../../users.types";
import type { UsersListProps } from "./users-list.types";

/**
 * Role badge configuration
 */
const roleBadgeVariants: Record<
	UserRole,
	{ label: string; variant: "default" | "secondary" | "destructive" | "outline" }
> = {
	super_admin: { label: "Super Admin", variant: "destructive" },
	admin: { label: "Admin", variant: "default" },
	moderator: { label: "Moderator", variant: "secondary" },
	premium: { label: "Premium", variant: "outline" },
	user: { label: "User", variant: "outline" },
};

/**
 * Filter definitions for user list
 */
const filterDefinitions: readonly FilterDefinition[] = [
	{
		id: "role",
		label: "Role",
		type: "select",
		options: [
			{ value: "all", label: "All Roles" },
			{ value: "super_admin", label: "Super Admin" },
			{ value: "admin", label: "Admin" },
			{ value: "moderator", label: "Moderator" },
			{ value: "premium", label: "Premium" },
			{ value: "user", label: "User" },
		],
		width: "130px",
	},
	{
		id: "status",
		label: "Status",
		type: "select",
		options: [
			{ value: "all", label: "All Status" },
			{ value: "active", label: "Active" },
			{ value: "banned", label: "Banned" },
		],
		width: "120px",
	},
	{
		id: "emailVerified",
		label: "Email",
		type: "select",
		options: [
			{ value: "all", label: "All Email Status" },
			{ value: "true", label: "Verified" },
			{ value: "false", label: "Unverified" },
		],
		width: "140px",
	},
];

/**
 * UsersList component displays users in a data table with filters and bulk actions.
 */
export function UsersList({ onUserSelect }: UsersListProps) {
	// State
	const [search, setSearch] = useState("");
	const [filterValues, setFilterValues] = useState<FilterValues>({});
	const [sort, setSort] = useState<SortState>({ column: "createdAt", direction: "desc" });
	const [pagination, setPagination] = useState<PaginationState>({
		page: 1,
		pageSize: 20,
		total: 0,
	});
	const [selectedIds, setSelectedIds] = useState<readonly (string | number)[]>([]);

	// Build filters from state (treat "all" as undefined)
	const filters: UserFilters = useMemo(
		() => ({
			search: search || undefined,
			role:
				filterValues.role && filterValues.role !== "all"
					? (filterValues.role as UserRole)
					: undefined,
			status:
				filterValues.status && filterValues.status !== "all"
					? (filterValues.status as UserStatus)
					: undefined,
			emailVerified:
				filterValues.emailVerified === "true"
					? true
					: filterValues.emailVerified === "false"
						? false
						: undefined,
		}),
		[search, filterValues.role, filterValues.status, filterValues.emailVerified]
	);

	// Queries and mutations
	const { data, isLoading } = useUsers(filters, {
		page: pagination.page,
		limit: pagination.pageSize,
		sortBy: sort.column,
		sortOrder: sort.direction,
	});
	const exportMutation = useExportUsers();
	const batchMutation = useBatchAction();
	const unbanMutation = useUnbanUser();

	// Update pagination total when data changes
	if (data?.pagination && data.pagination.total !== pagination.total) {
		setPagination((prev) => ({ ...prev, total: data.pagination.total }));
	}

	// Handlers
	const handleClearFilters = useCallback(() => {
		setSearch("");
		setFilterValues({});
	}, []);

	const handleExport = useCallback(() => {
		exportMutation.mutate(filters);
	}, [exportMutation.mutate, filters]);

	const handleBulkBan = useCallback(() => {
		if (selectedIds.length === 0) return;
		batchMutation.mutate(
			{
				action: "ban",
				userIds: selectedIds as string[],
				data: { reason: "Bulk ban from admin panel" },
			},
			{
				onSuccess: () => setSelectedIds([]),
			}
		);
	}, [batchMutation, selectedIds]);

	const handleBulkUnban = useCallback(() => {
		if (selectedIds.length === 0) return;
		batchMutation.mutate(
			{
				action: "unban",
				userIds: selectedIds as string[],
			},
			{
				onSuccess: () => setSelectedIds([]),
			}
		);
	}, [batchMutation, selectedIds]);

	// Column definitions
	const columns: ColumnDef<User>[] = [
		{
			id: "user",
			header: "User",
			sortable: false,
			cell: (row) => (
				<div className="flex items-center gap-3">
					<Avatar className="h-8 w-8">
						<AvatarImage src={row.image ?? undefined} alt={row.name ?? row.email} />
						<AvatarFallback>{(row.name ?? row.email).slice(0, 2).toUpperCase()}</AvatarFallback>
					</Avatar>
					<div className="flex flex-col">
						<span className="font-medium">{row.name ?? "No name"}</span>
						<span className="text-xs text-muted-foreground">{row.email}</span>
					</div>
				</div>
			),
		},
		{
			id: "role",
			header: "Role",
			sortable: true,
			cell: (row) => {
				const config = roleBadgeVariants[row.role];
				return <Badge variant={config.variant}>{config.label}</Badge>;
			},
		},
		{
			id: "status",
			header: "Status",
			sortable: false,
			cell: (row) => (
				<div className="flex items-center gap-2">
					{row.banned ? (
						<Badge variant="destructive" className="gap-1">
							<Ban className="h-3 w-3" />
							Banned
						</Badge>
					) : (
						<Badge variant="outline" className="gap-1 text-green-600 border-green-200 bg-green-50">
							<UserCheck className="h-3 w-3" />
							Active
						</Badge>
					)}
				</div>
			),
		},
		{
			id: "emailVerified",
			header: "Email",
			sortable: false,
			hideOnMobile: true,
			cell: (row) =>
				row.emailVerified ? (
					<Badge variant="outline" className="gap-1 text-green-600 border-green-200 bg-green-50">
						Verified
					</Badge>
				) : (
					<Badge variant="outline" className="gap-1 text-amber-600 border-amber-200 bg-amber-50">
						Pending
					</Badge>
				),
		},
		{
			id: "createdAt",
			header: "Joined",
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
						<DropdownMenuItem onClick={() => onUserSelect?.(row)}>View Details</DropdownMenuItem>
						<DropdownMenuSeparator />
						<DropdownMenuItem>
							<Shield className="mr-2 h-4 w-4" />
							Change Role
						</DropdownMenuItem>
						{row.banned ? (
							<DropdownMenuItem onClick={() => unbanMutation.mutate(row.id)}>
								<UserCheck className="mr-2 h-4 w-4" />
								Unban User
							</DropdownMenuItem>
						) : (
							<DropdownMenuItem className="text-destructive">
								<UserX className="mr-2 h-4 w-4" />
								Ban User
							</DropdownMenuItem>
						)}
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
				searchPlaceholder="Search by name or email..."
				searchValue={search}
				onSearchChange={setSearch}
				onClear={handleClearFilters}
				actions={
					<Button
						variant="outline"
						size="sm"
						onClick={handleExport}
						disabled={exportMutation.isPending}
					>
						<Download className="mr-2 h-4 w-4" />
						Export
					</Button>
				}
				testId="users-filters"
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
				onRowClick={onUserSelect}
				emptyState={
					<div className="py-8 text-center">
						<ShieldAlert className="mx-auto h-12 w-12 text-muted-foreground/50" />
						<p className="mt-2 text-muted-foreground">No users found</p>
					</div>
				}
				testId="users-table"
			/>

			<BulkActionBar
				selectedCount={selectedIds.length}
				actions={[
					{
						id: "ban",
						label: "Ban Selected",
						variant: "destructive",
						onClick: handleBulkBan,
						disabled: batchMutation.isPending,
						icon: <Ban className="mr-1 h-4 w-4" />,
					},
					{
						id: "unban",
						label: "Unban Selected",
						variant: "outline",
						onClick: handleBulkUnban,
						disabled: batchMutation.isPending,
						icon: <UserCheck className="mr-1 h-4 w-4" />,
					},
				]}
				onClearSelection={() => setSelectedIds([])}
				testId="users-bulk-actions"
			/>
		</div>
	);
}

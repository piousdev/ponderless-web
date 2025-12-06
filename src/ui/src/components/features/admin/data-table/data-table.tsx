import { useCallback, useMemo } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { SortableHeader, TablePagination } from "./components";
import type { AdminDataTableProps, ColumnDef } from "./data-table.types";

/**
 * Renders a cell value based on column definition
 */
function renderCell<TData>(row: TData, column: ColumnDef<TData>): React.ReactNode {
	if (typeof column.cell === "function") {
		return column.cell(row);
	}
	const value = row[column.cell];
	return value === null || value === undefined ? "" : String(value);
}

/**
 * Loading skeleton for table rows
 */
function TableSkeleton({
	columns,
	rows = 5,
	selectable,
}: {
	readonly columns: number;
	readonly rows?: number;
	readonly selectable?: boolean;
}) {
	return (
		<>
			{Array.from({ length: rows }).map((_, rowIndex) => (
				// biome-ignore lint/suspicious/noArrayIndexKey: Skeleton rows are static placeholders
				<TableRow key={`skeleton-${rowIndex}`}>
					{selectable && (
						<TableCell className="w-[40px]">
							<Skeleton className="h-4 w-4" />
						</TableCell>
					)}
					{Array.from({ length: columns }).map((_, colIndex) => (
						// biome-ignore lint/suspicious/noArrayIndexKey: Skeleton cells are static placeholders
						<TableCell key={`skeleton-${rowIndex}-${colIndex}`}>
							<Skeleton className="h-4 w-full max-w-[200px]" />
						</TableCell>
					))}
				</TableRow>
			))}
		</>
	);
}

/**
 * Reusable admin data table with pagination, sorting, and selection.
 *
 * Features:
 * - Column sorting with visual indicators
 * - Pagination with page size selector
 * - Row selection with checkbox
 * - Loading skeleton state
 * - Empty state support
 * - Responsive design (hides columns on mobile)
 *
 * @example
 * ```tsx
 * <AdminDataTable
 *   data={users}
 *   columns={[
 *     { id: 'name', header: 'Name', cell: 'name', sortable: true },
 *     { id: 'email', header: 'Email', cell: 'email' },
 *     { id: 'actions', header: '', cell: (row) => <ActionsMenu row={row} /> },
 *   ]}
 *   pagination={{ page: 1, pageSize: 10, total: 100 }}
 *   onPaginationChange={setPagination}
 *   selectable
 *   selectedIds={selectedIds}
 *   onSelectionChange={setSelectedIds}
 * />
 * ```
 */
export function AdminDataTable<TData extends { id: string | number }>({
	data,
	columns,
	isLoading = false,
	sort,
	onSortChange,
	pagination,
	onPaginationChange,
	selectable = false,
	selectedIds = [],
	onSelectionChange,
	emptyState,
	onRowClick,
	className,
	testId = "admin-data-table",
}: AdminDataTableProps<TData>) {
	const allIds = useMemo(() => data.map((row) => row.id), [data]);
	const allSelected = allIds.length > 0 && allIds.every((id) => selectedIds.includes(id));
	const someSelected = selectedIds.length > 0 && !allSelected;

	const handleSelectAll = useCallback(
		(checked: boolean) => {
			if (!onSelectionChange) return;
			onSelectionChange(checked ? allIds : []);
		},
		[allIds, onSelectionChange]
	);

	const handleSelectRow = useCallback(
		(id: string | number, checked: boolean) => {
			if (!onSelectionChange) return;
			if (checked) {
				onSelectionChange([...selectedIds, id]);
			} else {
				onSelectionChange(selectedIds.filter((selectedId) => selectedId !== id));
			}
		},
		[selectedIds, onSelectionChange]
	);

	const isEmpty = !isLoading && data.length === 0;

	return (
		<div className={cn("rounded-md border", className)} data-testid={testId}>
			<Table>
				<TableHeader>
					<TableRow>
						{selectable && (
							<TableHead className="w-[40px]">
								<Checkbox
									checked={allSelected}
									onCheckedChange={handleSelectAll}
									aria-label="Select all rows"
									className={someSelected ? "data-[state=checked]:bg-primary/50" : ""}
									data-state={
										someSelected ? "indeterminate" : allSelected ? "checked" : "unchecked"
									}
								/>
							</TableHead>
						)}
						{columns.map((column) => (
							<SortableHeader
								key={column.id}
								column={column.id}
								label={column.header}
								sortable={column.sortable}
								currentSort={sort}
								onSortChange={onSortChange}
								align={column.align}
							/>
						))}
					</TableRow>
				</TableHeader>
				<TableBody>
					{isLoading ? (
						<TableSkeleton columns={columns.length} selectable={selectable} />
					) : isEmpty ? (
						<TableRow>
							<TableCell
								colSpan={columns.length + (selectable ? 1 : 0)}
								className="h-24 text-center"
							>
								{emptyState ?? <span className="text-muted-foreground">No results found</span>}
							</TableCell>
						</TableRow>
					) : (
						data.map((row) => {
							const isSelected = selectedIds.includes(row.id);
							return (
								<TableRow
									key={row.id}
									data-state={isSelected ? "selected" : undefined}
									className={cn(onRowClick && "cursor-pointer")}
									onClick={() => onRowClick?.(row)}
								>
									{selectable && (
										<TableCell className="w-[40px]" onClick={(e) => e.stopPropagation()}>
											<Checkbox
												checked={isSelected}
												onCheckedChange={(checked) => handleSelectRow(row.id, checked === true)}
												aria-label={`Select row ${row.id}`}
											/>
										</TableCell>
									)}
									{columns.map((column) => (
										<TableCell
											key={column.id}
											style={{ width: column.width }}
											className={cn(
												column.align === "center" && "text-center",
												column.align === "right" && "text-right",
												column.hideOnMobile && "hidden md:table-cell"
											)}
										>
											{renderCell(row, column)}
										</TableCell>
									))}
								</TableRow>
							);
						})
					)}
				</TableBody>
			</Table>

			{pagination && onPaginationChange && (
				<TablePagination pagination={pagination} onPaginationChange={onPaginationChange} />
			)}
		</div>
	);
}

import type { ReactNode } from "react";

/**
 * Sorting direction for table columns
 */
export type SortDirection = "asc" | "desc";

/**
 * Column sort state
 */
export type SortState = Readonly<{
	/** Column key being sorted */
	column: string;
	/** Sort direction */
	direction: SortDirection;
}>;

/**
 * Pagination state
 */
export type PaginationState = Readonly<{
	/** Current page (1-indexed) */
	page: number;
	/** Items per page */
	pageSize: number;
	/** Total number of items */
	total: number;
}>;

/**
 * Column definition for the data table
 */
export type ColumnDef<TData> = Readonly<{
	/** Unique identifier for the column */
	id: string;
	/** Header label */
	header: string;
	/** Cell renderer or accessor key */
	cell: keyof TData | ((row: TData) => ReactNode);
	/** Whether column is sortable */
	sortable?: boolean;
	/** Column width (CSS value) */
	width?: string;
	/** Alignment */
	align?: "left" | "center" | "right";
	/** Whether to hide on mobile */
	hideOnMobile?: boolean;
}>;

/**
 * Props for the AdminDataTable component
 */
export interface AdminDataTableProps<TData extends { id: string | number }> {
	/** Array of data to display */
	readonly data: readonly TData[];
	/** Column definitions */
	readonly columns: readonly ColumnDef<TData>[];
	/** Whether data is loading */
	readonly isLoading?: boolean;
	/** Current sort state */
	readonly sort?: SortState;
	/** Callback when sort changes */
	readonly onSortChange?: (sort: SortState) => void;
	/** Current pagination state */
	readonly pagination?: PaginationState;
	/** Callback when pagination changes */
	readonly onPaginationChange?: (pagination: PaginationState) => void;
	/** Whether rows are selectable */
	readonly selectable?: boolean;
	/** Currently selected row IDs */
	readonly selectedIds?: readonly (string | number)[];
	/** Callback when selection changes */
	readonly onSelectionChange?: (ids: readonly (string | number)[]) => void;
	/** Empty state component */
	readonly emptyState?: ReactNode;
	/** Row click handler */
	readonly onRowClick?: (row: TData) => void;
	/** Additional CSS class */
	readonly className?: string;
	/** Test ID for testing */
	readonly testId?: string;
}

/**
 * Props for table pagination
 */
export interface TablePaginationProps {
	readonly pagination: PaginationState;
	readonly onPaginationChange: (pagination: PaginationState) => void;
	readonly pageSizeOptions?: readonly number[];
}

/**
 * Props for table header cell with sorting
 */
export interface SortableHeaderProps {
	readonly column: string;
	readonly label: string;
	readonly sortable?: boolean;
	readonly currentSort?: SortState;
	readonly onSortChange?: (sort: SortState) => void;
	readonly align?: "left" | "center" | "right";
}

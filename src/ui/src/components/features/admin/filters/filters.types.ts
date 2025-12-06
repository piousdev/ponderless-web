import type { ReactNode } from "react";

/**
 * Filter option for select/dropdown filters
 */
export type FilterOption = Readonly<{
	/** Value to use when selected */
	value: string;
	/** Display label */
	label: string;
	/** Whether option is disabled */
	disabled?: boolean;
}>;

/**
 * Filter definition for dynamic filter generation
 */
export type FilterDefinition = Readonly<{
	/** Unique filter ID */
	id: string;
	/** Filter label */
	label: string;
	/** Filter type */
	type: "select" | "search" | "date-range";
	/** Options for select type */
	options?: readonly FilterOption[];
	/** Placeholder text */
	placeholder?: string;
	/** Default value */
	defaultValue?: string;
	/** Width (CSS value or "full") */
	width?: string;
}>;

/**
 * Filter values map
 */
export type FilterValues = Readonly<Record<string, string | undefined>>;

/**
 * Props for the AdminFilters component
 */
export interface AdminFiltersProps {
	/** Filter definitions */
	readonly filters: readonly FilterDefinition[];
	/** Current filter values */
	readonly values: FilterValues;
	/** Callback when any filter changes */
	readonly onValuesChange: (values: FilterValues) => void;
	/** Whether to show a search input */
	readonly showSearch?: boolean;
	/** Search placeholder */
	readonly searchPlaceholder?: string;
	/** Search value */
	readonly searchValue?: string;
	/** Search change handler */
	readonly onSearchChange?: (value: string) => void;
	/** Additional actions slot (e.g., export button) */
	readonly actions?: ReactNode;
	/** Whether filters are loading */
	readonly isLoading?: boolean;
	/** Callback to clear all filters */
	readonly onClear?: () => void;
	/** Additional CSS class */
	readonly className?: string;
	/** Test ID for testing */
	readonly testId?: string;
}

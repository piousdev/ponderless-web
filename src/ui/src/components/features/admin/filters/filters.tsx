import { Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import type { AdminFiltersProps, FilterDefinition } from "./filters.types";

/**
 * Render a single filter based on its definition
 */
function FilterInput({
	filter,
	value,
	onChange,
	isLoading,
}: {
	readonly filter: FilterDefinition;
	readonly value: string | undefined;
	readonly onChange: (value: string) => void;
	readonly isLoading?: boolean;
}) {
	if (isLoading) {
		return <Skeleton className="h-9 w-full" style={{ width: filter.width || "150px" }} />;
	}

	if (filter.type === "select" && filter.options) {
		return (
			<Select value={value || ""} onValueChange={onChange}>
				<SelectTrigger
					className="h-9"
					style={{ width: filter.width || "150px" }}
					aria-label={filter.label}
				>
					<SelectValue placeholder={filter.placeholder || filter.label} />
				</SelectTrigger>
				<SelectContent>
					{filter.options.map((option) => (
						<SelectItem key={option.value} value={option.value} disabled={option.disabled}>
							{option.label}
						</SelectItem>
					))}
				</SelectContent>
			</Select>
		);
	}

	// Default to text input for search type
	return (
		<Input
			type="text"
			placeholder={filter.placeholder || filter.label}
			value={value || ""}
			onChange={(e) => onChange(e.target.value)}
			className="h-9"
			style={{ width: filter.width || "200px" }}
			aria-label={filter.label}
		/>
	);
}

/**
 * Admin filter bar with search input, dropdown filters, and actions.
 *
 * Supports:
 * - Search input with icon
 * - Select dropdowns
 * - Clear all filters button
 * - Custom actions slot
 *
 * @example
 * ```tsx
 * <AdminFilters
 *   filters={[
 *     { id: 'status', label: 'Status', type: 'select', options: statusOptions },
 *     { id: 'role', label: 'Role', type: 'select', options: roleOptions },
 *   ]}
 *   values={filterValues}
 *   onValuesChange={setFilterValues}
 *   showSearch
 *   searchValue={search}
 *   onSearchChange={setSearch}
 *   onClear={() => { setSearch(''); setFilterValues({}); }}
 * />
 * ```
 */
export function AdminFilters({
	filters,
	values,
	onValuesChange,
	showSearch = false,
	searchPlaceholder = "Search...",
	searchValue = "",
	onSearchChange,
	actions,
	isLoading = false,
	onClear,
	className,
	testId = "admin-filters",
}: AdminFiltersProps) {
	const handleFilterChange = (filterId: string, value: string) => {
		onValuesChange({
			...values,
			[filterId]: value || undefined,
		});
	};

	const hasActiveFilters =
		searchValue || Object.values(values).some((v) => v !== undefined && v !== "");

	return (
		<div className={cn("flex flex-wrap items-center gap-3", className)} data-testid={testId}>
			{showSearch && (
				<div className="relative">
					<Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
					{isLoading ? (
						<Skeleton className="h-9 w-[250px]" />
					) : (
						<Input
							type="search"
							placeholder={searchPlaceholder}
							value={searchValue}
							onChange={(e) => onSearchChange?.(e.target.value)}
							className="h-9 w-[250px] pl-8"
							aria-label="Search"
						/>
					)}
				</div>
			)}

			{filters.map((filter) => (
				<FilterInput
					key={filter.id}
					filter={filter}
					value={values[filter.id]}
					onChange={(value) => handleFilterChange(filter.id, value)}
					isLoading={isLoading}
				/>
			))}

			{onClear && hasActiveFilters && (
				<Button
					variant="ghost"
					size="sm"
					onClick={onClear}
					className="h-9 gap-1"
					aria-label="Clear all filters"
				>
					<X className="h-4 w-4" />
					Clear
				</Button>
			)}

			{actions && <div className="ml-auto flex items-center gap-2">{actions}</div>}
		</div>
	);
}

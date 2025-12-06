import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TableHead } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import type { SortableHeaderProps } from "../../data-table.types";

/**
 * Sortable table header cell with sort indicator
 */
export function SortableHeader({
	column,
	label,
	sortable = false,
	currentSort,
	onSortChange,
	align = "left",
}: SortableHeaderProps) {
	const isSorted = currentSort?.column === column;
	const direction = isSorted ? currentSort.direction : undefined;

	const handleSort = () => {
		if (!sortable || !onSortChange) return;

		// Toggle direction or set to asc for new column
		const newDirection = isSorted && direction === "asc" ? "desc" : "asc";
		onSortChange({ column, direction: newDirection });
	};

	const alignClass = {
		left: "text-left",
		center: "text-center",
		right: "text-right",
	}[align];

	if (!sortable) {
		return <TableHead className={alignClass}>{label}</TableHead>;
	}

	return (
		<TableHead className={cn(alignClass, "p-0")}>
			<Button
				variant="ghost"
				size="sm"
				onClick={handleSort}
				className={cn(
					"h-8 w-full justify-start gap-1 font-medium hover:bg-transparent",
					align === "right" && "justify-end",
					align === "center" && "justify-center"
				)}
			>
				{label}
				{isSorted ? (
					direction === "asc" ? (
						<ArrowUp className="h-4 w-4" />
					) : (
						<ArrowDown className="h-4 w-4" />
					)
				) : (
					<ArrowUpDown className="h-4 w-4 opacity-50" />
				)}
			</Button>
		</TableHead>
	);
}

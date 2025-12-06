import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import type { TablePaginationProps } from "../../data-table.types";

const DEFAULT_PAGE_SIZE_OPTIONS = [10, 20, 50, 100] as const;

/**
 * Table pagination controls with page size selector
 */
export function TablePagination({
	pagination,
	onPaginationChange,
	pageSizeOptions = DEFAULT_PAGE_SIZE_OPTIONS,
}: TablePaginationProps) {
	const { page, pageSize, total } = pagination;
	const totalPages = Math.ceil(total / pageSize);
	const startItem = (page - 1) * pageSize + 1;
	const endItem = Math.min(page * pageSize, total);

	const goToPage = (newPage: number) => {
		if (newPage < 1 || newPage > totalPages) return;
		onPaginationChange({ ...pagination, page: newPage });
	};

	const handlePageSizeChange = (value: string) => {
		const newPageSize = Number.parseInt(value, 10);
		// Reset to page 1 when changing page size
		onPaginationChange({ ...pagination, pageSize: newPageSize, page: 1 });
	};

	return (
		<div className="flex flex-col gap-4 px-2 py-4 sm:flex-row sm:items-center sm:justify-between">
			<div className="text-sm text-muted-foreground">
				{total > 0 ? (
					<>
						Showing <span className="font-medium">{startItem}</span> to{" "}
						<span className="font-medium">{endItem}</span> of{" "}
						<span className="font-medium">{total}</span> results
					</>
				) : (
					"No results"
				)}
			</div>

			<div className="flex items-center gap-4">
				<div className="flex items-center gap-2">
					<span className="text-sm text-muted-foreground">Rows per page</span>
					<Select value={String(pageSize)} onValueChange={handlePageSizeChange}>
						<SelectTrigger className="h-8 w-[70px]">
							<SelectValue placeholder={pageSize} />
						</SelectTrigger>
						<SelectContent>
							{pageSizeOptions.map((size) => (
								<SelectItem key={size} value={String(size)}>
									{size}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
				</div>

				<div className="flex items-center gap-1">
					<Button
						variant="outline"
						size="icon"
						className="h-8 w-8"
						onClick={() => goToPage(1)}
						disabled={page === 1}
						aria-label="Go to first page"
					>
						<ChevronsLeft className="h-4 w-4" />
					</Button>
					<Button
						variant="outline"
						size="icon"
						className="h-8 w-8"
						onClick={() => goToPage(page - 1)}
						disabled={page === 1}
						aria-label="Go to previous page"
					>
						<ChevronLeft className="h-4 w-4" />
					</Button>
					<span className="flex h-8 min-w-[100px] items-center justify-center text-sm">
						Page {page} of {totalPages || 1}
					</span>
					<Button
						variant="outline"
						size="icon"
						className="h-8 w-8"
						onClick={() => goToPage(page + 1)}
						disabled={page >= totalPages}
						aria-label="Go to next page"
					>
						<ChevronRight className="h-4 w-4" />
					</Button>
					<Button
						variant="outline"
						size="icon"
						className="h-8 w-8"
						onClick={() => goToPage(totalPages)}
						disabled={page >= totalPages}
						aria-label="Go to last page"
					>
						<ChevronsRight className="h-4 w-4" />
					</Button>
				</div>
			</div>
		</div>
	);
}

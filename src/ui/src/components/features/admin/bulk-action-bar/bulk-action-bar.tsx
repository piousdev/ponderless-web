import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { BulkActionBarProps } from "./bulk-action-bar.types";

/**
 * Bulk action bar that appears when items are selected.
 *
 * Features:
 * - Shows selected count
 * - Action buttons
 * - Clear selection button
 * - Smooth slide-in animation
 *
 * @example
 * ```tsx
 * <BulkActionBar
 *   selectedCount={selectedIds.length}
 *   visible={selectedIds.length > 0}
 *   actions={[
 *     { id: 'delete', label: 'Delete', variant: 'destructive', onClick: handleDelete },
 *     { id: 'export', label: 'Export', variant: 'outline', onClick: handleExport },
 *   ]}
 *   onClearSelection={() => setSelectedIds([])}
 * />
 * ```
 */
export function BulkActionBar({
	selectedCount,
	actions,
	onClearSelection,
	visible = selectedCount > 0,
	className,
	testId = "bulk-action-bar",
}: BulkActionBarProps) {
	if (!visible) return null;

	return (
		<div
			className={cn(
				"sticky bottom-4 z-10 mx-auto flex w-fit items-center gap-3 rounded-lg border bg-background px-4 py-2 shadow-lg",
				"animate-in slide-in-from-bottom-2 duration-200",
				className
			)}
			data-testid={testId}
		>
			<span className="text-sm font-medium">
				{selectedCount} item{selectedCount !== 1 ? "s" : ""} selected
			</span>

			<div className="h-4 w-px bg-border" />

			<div className="flex items-center gap-2">
				{actions.map((action) => (
					<Button
						key={action.id}
						variant={action.variant || "default"}
						size="sm"
						onClick={action.onClick}
						disabled={action.disabled}
					>
						{action.icon}
						{action.label}
					</Button>
				))}
			</div>

			{onClearSelection && (
				<>
					<div className="h-4 w-px bg-border" />
					<Button variant="ghost" size="sm" onClick={onClearSelection} aria-label="Clear selection">
						<X className="h-4 w-4" />
					</Button>
				</>
			)}
		</div>
	);
}

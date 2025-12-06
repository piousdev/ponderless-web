import { FileQuestion } from "lucide-react";
import { cn } from "@/lib/utils";
import type { AdminEmptyStateProps } from "./empty-state.types";

/**
 * Empty state component for admin pages.
 *
 * Displays when there's no data to show, with optional action buttons.
 *
 * @example
 * ```tsx
 * <AdminEmptyState
 *   icon={Users}
 *   title="No users found"
 *   description="Try adjusting your filters or create a new user."
 *   action={
 *     <Button onClick={handleCreate}>
 *       <Plus className="mr-2 h-4 w-4" />
 *       Add User
 *     </Button>
 *   }
 * />
 * ```
 */
export function AdminEmptyState({
	icon: Icon = FileQuestion,
	title,
	description,
	action,
	secondaryAction,
	className,
	testId = "admin-empty-state",
}: AdminEmptyStateProps) {
	return (
		<div
			className={cn("flex flex-col items-center justify-center py-12 text-center", className)}
			data-testid={testId}
		>
			<div className="flex h-16 w-16 items-center justify-center rounded-full bg-muted">
				<Icon className="h-8 w-8 text-muted-foreground" />
			</div>

			<h3 className="mt-4 text-lg font-semibold">{title}</h3>

			{description && <p className="mt-2 max-w-sm text-sm text-muted-foreground">{description}</p>}

			{(action || secondaryAction) && (
				<div className="mt-6 flex items-center gap-3">
					{action}
					{secondaryAction}
				</div>
			)}
		</div>
	);
}

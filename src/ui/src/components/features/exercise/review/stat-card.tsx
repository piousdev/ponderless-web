import { cn } from "@/lib/utils";
import type { StatCardProps } from "./review.types";

/**
 * Stat card component for displaying session statistics.
 */
export function StatCard({ label, value, icon, description, className }: StatCardProps) {
	return (
		<div className={cn("flex flex-col rounded-lg border bg-card p-4", className)}>
			<div className="flex items-center gap-2">
				{icon && <span className="text-muted-foreground">{icon}</span>}
				<span className="text-sm text-muted-foreground">{label}</span>
			</div>

			<span className="mt-2 text-2xl font-semibold">{value}</span>

			{description && <span className="mt-1 text-xs text-muted-foreground">{description}</span>}
		</div>
	);
}

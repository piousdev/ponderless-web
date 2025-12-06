import { cn } from "@/lib/utils";
import type { TopProgressBarProps } from "./top-progress-bar.types";

/**
 * Fixed top progress bar for page loading and multi-step flows.
 * Positioned at the very top of the viewport.
 */
export function TopProgressBar({
	progress,
	indeterminate = false,
	visible = true,
	className,
}: TopProgressBarProps) {
	if (!visible) return null;

	return (
		<div
			role="progressbar"
			aria-valuenow={indeterminate ? undefined : progress}
			aria-valuemin={0}
			aria-valuemax={100}
			aria-label="Progress"
			className={cn("fixed inset-x-0 top-0 z-50 h-1 bg-muted/30", className)}
		>
			<div
				className={cn(
					"h-full bg-primary transition-all duration-300 ease-out",
					indeterminate && "animate-indeterminate-progress"
				)}
				style={indeterminate ? undefined : { width: `${Math.min(100, Math.max(0, progress))}%` }}
			/>
		</div>
	);
}

import { cn } from "@/lib/utils";
import type { ScoreDisplayProps } from "./review.types";

/**
 * Get score color based on percentage
 */
function getScoreColor(percentage: number) {
	if (percentage >= 80) return "text-green-600 dark:text-green-400";
	if (percentage >= 60) return "text-yellow-600 dark:text-yellow-400";
	return "text-red-600 dark:text-red-400";
}

/**
 * Get score background based on percentage
 */
function getScoreBg(percentage: number) {
	if (percentage >= 80) return "bg-green-100 dark:bg-green-950/50";
	if (percentage >= 60) return "bg-yellow-100 dark:bg-yellow-950/50";
	return "bg-red-100 dark:bg-red-950/50";
}

/**
 * Score display component.
 * Shows points earned with visual indicator.
 */
export function ScoreDisplay({
	pointsEarned,
	maxPoints,
	percentage,
	size = "md",
	className,
}: ScoreDisplayProps) {
	const computedPercentage = percentage ?? (maxPoints > 0 ? (pointsEarned / maxPoints) * 100 : 0);
	const roundedPercentage = Math.round(computedPercentage);

	const sizeClasses = {
		sm: {
			container: "p-3",
			percentage: "text-2xl",
			points: "text-sm",
		},
		md: {
			container: "p-4",
			percentage: "text-4xl",
			points: "text-base",
		},
		lg: {
			container: "p-6",
			percentage: "text-6xl",
			points: "text-lg",
		},
	};

	return (
		<div
			className={cn(
				"flex flex-col items-center justify-center rounded-lg",
				getScoreBg(roundedPercentage),
				sizeClasses[size].container,
				className
			)}
		>
			{/* Percentage */}
			<span
				className={cn(
					"font-bold tabular-nums",
					sizeClasses[size].percentage,
					getScoreColor(roundedPercentage)
				)}
			>
				{roundedPercentage}%
			</span>

			{/* Points */}
			<span className={cn("text-muted-foreground", sizeClasses[size].points)}>
				{pointsEarned} / {maxPoints} points
			</span>
		</div>
	);
}

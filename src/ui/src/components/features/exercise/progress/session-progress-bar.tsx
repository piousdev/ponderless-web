import { Pause, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { SessionProgressBarProps } from "./session-progress-bar.types";

/**
 * Format seconds into MM:SS or HH:MM:SS format
 */
function formatTime(seconds: number): string {
	const hours = Math.floor(seconds / 3600);
	const minutes = Math.floor((seconds % 3600) / 60);
	const secs = seconds % 60;

	if (hours > 0) {
		return `${hours}:${String(minutes).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
	}
	return `${minutes}:${String(secs).padStart(2, "0")}`;
}

/**
 * Session progress bar for exercise sessions.
 * Shows current exercise, total progress, and optional timer.
 */
export function SessionProgressBar({
	progress,
	stepProgress,
	moduleName,
	showTimer = false,
	timeRemaining,
	isPaused = false,
	onPauseToggle,
	className,
}: SessionProgressBarProps) {
	// Use step progress for multi-step exercises, otherwise session progress
	const displayCurrent = stepProgress?.current ?? progress.current;
	const displayTotal = stepProgress?.total ?? progress.total;
	const displayPercentage =
		displayTotal > 0 ? Math.round((displayCurrent / displayTotal) * 100) : 0;

	return (
		<div className={cn("flex items-center gap-4 rounded-lg bg-muted/50 px-4 py-3", className)}>
			{/* Module name (if provided) */}
			{moduleName && (
				<span className="hidden text-sm font-medium text-muted-foreground sm:block">
					{moduleName}
				</span>
			)}

			{/* Progress indicator */}
			<div className="flex flex-1 items-center gap-3">
				{/* Text progress */}
				<span className="whitespace-nowrap text-sm font-medium">
					{displayCurrent} / {displayTotal}
				</span>

				{/* Progress bar */}
				<div
					role="progressbar"
					aria-valuenow={displayPercentage}
					aria-valuemin={0}
					aria-valuemax={100}
					aria-label={
						stepProgress
							? `Step ${displayCurrent} of ${displayTotal}`
							: `Exercise ${displayCurrent} of ${displayTotal}`
					}
					className="relative h-2 flex-1 overflow-hidden rounded-full bg-muted"
				>
					<div
						className="h-full bg-primary transition-all duration-300 ease-out"
						style={{ width: `${displayPercentage}%` }}
					/>
					{/* Position markers */}
					<div className="absolute inset-0 flex items-center justify-between px-0.5">
						{Array.from({ length: displayTotal }, (_, i) => (
							<div
								key={`marker-${i.toString()}`}
								className={cn(
									"h-1.5 w-1.5 rounded-full transition-colors",
									i < displayCurrent - 1
										? "bg-primary-foreground/50"
										: i === displayCurrent - 1
											? "bg-primary-foreground"
											: "bg-muted-foreground/30"
								)}
							/>
						))}
					</div>
				</div>
			</div>

			{/* Timer (if shown) */}
			{showTimer && timeRemaining !== undefined && (
				<div className="flex items-center gap-2">
					<span
						className={cn(
							"font-mono text-sm tabular-nums",
							timeRemaining < 60 && "text-destructive",
							isPaused && "text-muted-foreground"
						)}
					>
						{formatTime(timeRemaining)}
					</span>

					{onPauseToggle && (
						<Button
							variant="ghost"
							size="icon"
							className="h-8 w-8"
							onClick={onPauseToggle}
							aria-label={isPaused ? "Resume timer" : "Pause timer"}
						>
							{isPaused ? (
								<Play className="h-4 w-4" aria-hidden="true" />
							) : (
								<Pause className="h-4 w-4" aria-hidden="true" />
							)}
						</Button>
					)}
				</div>
			)}
		</div>
	);
}

import { Clock, Pause, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import type { ExerciseTimerProps } from "./controls.types";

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
 * Exercise timer component.
 * Supports countdown and count-up modes with pause functionality.
 */
export function ExerciseTimer({
	timeLimit,
	timeElapsed = 0,
	isPaused = false,
	countdown = true,
	onTimeUp,
	onPauseToggle,
	showPauseControl = true,
	className,
}: ExerciseTimerProps) {
	const [elapsed, setElapsed] = useState(timeElapsed);
	const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
	const hasCalledTimeUpRef = useRef(false);

	// Calculate display time
	const displayTime = countdown ? Math.max(0, timeLimit - elapsed) : elapsed;
	const progress = countdown
		? ((timeLimit - elapsed) / timeLimit) * 100
		: Math.min(100, (elapsed / timeLimit) * 100);

	// Timer urgency level (for countdown mode)
	const urgencyLevel = countdown
		? displayTime <= 10
			? "critical"
			: displayTime <= 30
				? "warning"
				: "normal"
		: "normal";

	// Start/stop timer based on pause state
	useEffect(() => {
		if (isPaused) {
			if (intervalRef.current) {
				clearInterval(intervalRef.current);
				intervalRef.current = null;
			}
			return;
		}

		intervalRef.current = setInterval(() => {
			setElapsed((prev) => {
				const newElapsed = prev + 1;

				// Check if time is up (countdown mode)
				if (countdown && newElapsed >= timeLimit && !hasCalledTimeUpRef.current) {
					hasCalledTimeUpRef.current = true;
					onTimeUp?.();
				}

				return newElapsed;
			});
		}, 1000);

		return () => {
			if (intervalRef.current) {
				clearInterval(intervalRef.current);
			}
		};
	}, [isPaused, countdown, timeLimit, onTimeUp]);

	// Sync with external timeElapsed prop
	useEffect(() => {
		setElapsed(timeElapsed);
	}, [timeElapsed]);

	// Reset time up flag when timeLimit changes
	useEffect(() => {
		hasCalledTimeUpRef.current = false;
	}, []);

	return (
		<div className={cn("flex items-center gap-3", className)}>
			{/* Timer icon */}
			<Clock
				className={cn(
					"h-5 w-5",
					urgencyLevel === "critical" && "text-red-500 animate-pulse",
					urgencyLevel === "warning" && "text-yellow-500",
					urgencyLevel === "normal" && "text-muted-foreground",
					isPaused && "text-muted-foreground"
				)}
			/>

			{/* Time display */}
			<div className="flex flex-col gap-1">
				<span
					className={cn(
						"font-mono text-lg font-semibold tabular-nums",
						urgencyLevel === "critical" && "text-red-500",
						urgencyLevel === "warning" && "text-yellow-500",
						urgencyLevel === "normal" && "text-foreground",
						isPaused && "text-muted-foreground"
					)}
				>
					{formatTime(displayTime)}
				</span>

				{/* Progress bar */}
				<Progress
					value={progress}
					className={cn(
						"h-1 w-24",
						urgencyLevel === "critical" && "[&>div]:bg-red-500",
						urgencyLevel === "warning" && "[&>div]:bg-yellow-500"
					)}
				/>
			</div>

			{/* Pause/Resume button */}
			{showPauseControl && onPauseToggle && (
				<Button
					type="button"
					variant="ghost"
					size="icon"
					onClick={onPauseToggle}
					className="h-8 w-8"
					aria-label={isPaused ? "Resume timer" : "Pause timer"}
				>
					{isPaused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
				</Button>
			)}
		</div>
	);
}

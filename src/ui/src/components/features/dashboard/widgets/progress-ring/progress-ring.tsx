"use client";

import { cn } from "@/lib/utils";
import type { ProgressRingProps } from "./progress-ring.types";

/**
 * Circular progress indicator with optional label
 *
 * @example
 * ```tsx
 * <ProgressRing value={75} showPercentage />
 * <ProgressRing value={60} label="Daily Goal" />
 * ```
 */
export function ProgressRing({
	value,
	size = 120,
	strokeWidth = 10,
	color = "hsl(var(--primary))",
	trackColor = "hsl(var(--muted))",
	label,
	showPercentage = false,
	className,
}: ProgressRingProps) {
	const radius = (size - strokeWidth) / 2;
	const circumference = radius * 2 * Math.PI;
	const clampedValue = Math.min(100, Math.max(0, value));
	const offset = circumference - (clampedValue / 100) * circumference;

	return (
		<div className={cn("relative inline-flex items-center justify-center", className)}>
			<svg
				width={size}
				height={size}
				className="-rotate-90 transform"
				role="img"
				aria-label={`Progress: ${Math.round(clampedValue)}%`}
			>
				<title>Progress: {Math.round(clampedValue)}%</title>
				{/* Background track */}
				<circle
					cx={size / 2}
					cy={size / 2}
					r={radius}
					fill="none"
					stroke={trackColor}
					strokeWidth={strokeWidth}
				/>
				{/* Progress arc */}
				<circle
					cx={size / 2}
					cy={size / 2}
					r={radius}
					fill="none"
					stroke={color}
					strokeWidth={strokeWidth}
					strokeDasharray={circumference}
					strokeDashoffset={offset}
					strokeLinecap="round"
					className="transition-all duration-500 ease-out"
				/>
			</svg>
			{/* Center content */}
			<div className="absolute inset-0 flex flex-col items-center justify-center">
				{showPercentage && (
					<span className="text-2xl font-bold tabular-nums">{Math.round(clampedValue)}%</span>
				)}
				{label && <span className="text-xs text-muted-foreground text-center px-2">{label}</span>}
			</div>
		</div>
	);
}

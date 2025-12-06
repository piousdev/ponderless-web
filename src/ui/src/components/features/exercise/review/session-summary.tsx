import { CheckCircle, Clock, Lightbulb, SkipForward, Target } from "lucide-react";
import { cn } from "@/lib/utils";
import type { SessionSummaryProps } from "./review.types";
import { ScoreDisplay } from "./score-display";
import { StatCard } from "./stat-card";

/**
 * Format duration in seconds to human-readable format
 */
function formatDuration(seconds: number): string {
	if (seconds < 60) return `${seconds}s`;
	const mins = Math.floor(seconds / 60);
	const secs = seconds % 60;
	if (mins < 60) return secs > 0 ? `${mins}m ${secs}s` : `${mins}m`;
	const hours = Math.floor(mins / 60);
	const remainingMins = mins % 60;
	return `${hours}h ${remainingMins}m`;
}

/**
 * Get appropriate terminology based on exercise types
 */
function getTerminology(exercises?: readonly { exerciseType: string }[]): {
	itemSingular: string;
	itemPlural: string;
} {
	// Check if this is a single causal/guided analysis session
	const firstExercise = exercises?.[0];
	const isSingleAnalysis =
		exercises?.length === 1 &&
		firstExercise &&
		(firstExercise.exerciseType === "causal_analysis" ||
			firstExercise.exerciseType === "guided_analysis");

	if (isSingleAnalysis) {
		return {
			itemSingular: "analysis",
			itemPlural: "analyses",
		};
	}

	return {
		itemSingular: "exercise",
		itemPlural: "exercises",
	};
}

/**
 * Session summary component.
 * Shows overview stats for a completed session.
 */
export function SessionSummary({ session, exercises, className }: SessionSummaryProps) {
	const {
		exerciseCount,
		completedCount,
		totalDurationSeconds,
		totalPointsEarned,
		totalMaxPoints,
		hintsUsedTotal,
	} = session;

	const skippedCount = exerciseCount - completedCount;
	const percentage =
		totalMaxPoints && totalMaxPoints > 0
			? Math.round(((totalPointsEarned ?? 0) / totalMaxPoints) * 100)
			: 0;

	const terminology = getTerminology(exercises);

	return (
		<div className={cn("space-y-6", className)}>
			{/* Main score */}
			<div className="flex justify-center">
				<ScoreDisplay
					pointsEarned={totalPointsEarned ?? 0}
					maxPoints={totalMaxPoints ?? 0}
					percentage={percentage}
					size="lg"
				/>
			</div>

			{/* Stats grid */}
			<div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
				<StatCard
					label="Completed"
					value={`${completedCount}/${exerciseCount}`}
					icon={<CheckCircle className="h-4 w-4" />}
					description={terminology.itemPlural}
				/>

				<StatCard
					label="Time"
					value={formatDuration(totalDurationSeconds ?? 0)}
					icon={<Clock className="h-4 w-4" />}
					description="total duration"
				/>

				<StatCard
					label="Hints Used"
					value={hintsUsedTotal}
					icon={<Lightbulb className="h-4 w-4" />}
					description={hintsUsedTotal === 1 ? "hint" : "hints"}
				/>

				{skippedCount > 0 ? (
					<StatCard
						label="Skipped"
						value={skippedCount}
						icon={<SkipForward className="h-4 w-4" />}
						description={terminology.itemPlural}
					/>
				) : (
					<StatCard
						label="Accuracy"
						value={`${percentage}%`}
						icon={<Target className="h-4 w-4" />}
						description="score"
					/>
				)}
			</div>
		</div>
	);
}

import { ArrowRight, PartyPopper, RotateCcw, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { SessionResultsProps } from "./review.types";
import { ReviewList } from "./review-list";
import { SessionSummary } from "./session-summary";

/**
 * Get celebration message based on score
 */
function getCelebrationMessage(percentage: number) {
	if (percentage >= 90)
		return { icon: Trophy, message: "Outstanding! You've mastered this material!" };
	if (percentage >= 80)
		return { icon: PartyPopper, message: "Great job! You're doing really well!" };
	if (percentage >= 60)
		return { icon: PartyPopper, message: "Good effort! Keep practicing to improve." };
	return { icon: null, message: "Don't worry! Practice makes perfect." };
}

/**
 * Session results component.
 * Shows full session results with summary and detailed review.
 */
export function SessionResults({
	session,
	exercises,
	onContinue,
	onRetry,
	onReviewExercise: _onReviewExercise,
	className,
}: SessionResultsProps) {
	const percentage =
		session.totalMaxPoints && session.totalMaxPoints > 0
			? Math.round(((session.totalPointsEarned ?? 0) / session.totalMaxPoints) * 100)
			: 0;

	const celebration = getCelebrationMessage(percentage);
	const CelebrationIcon = celebration.icon;

	return (
		<div className={cn("space-y-8", className)}>
			{/* Header */}
			<div className="text-center space-y-2">
				<h1 className="text-2xl font-bold sm:text-3xl">Session Complete!</h1>
				<div className="flex items-center justify-center gap-2 text-muted-foreground">
					{CelebrationIcon && <CelebrationIcon className="h-5 w-5" />}
					<p>{celebration.message}</p>
				</div>
			</div>

			{/* Summary */}
			<SessionSummary session={session} exercises={exercises} />

			{/* Actions */}
			<div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
				{onRetry && (
					<Button type="button" variant="outline" onClick={onRetry} className="sm:order-1">
						<RotateCcw className="mr-2 h-4 w-4" />
						Try Again
					</Button>
				)}

				{onContinue && (
					<Button type="button" onClick={onContinue} className="sm:order-2">
						Continue Learning
						<ArrowRight className="ml-2 h-4 w-4" />
					</Button>
				)}
			</div>

			{/* Divider */}
			<div className="relative">
				<div className="absolute inset-0 flex items-center">
					<div className="w-full border-t" />
				</div>
				<div className="relative flex justify-center">
					<span className="bg-background px-3 text-sm text-muted-foreground">
						Review Your Answers
					</span>
				</div>
			</div>

			{/* Exercise review list */}
			<ReviewList exercises={exercises} />
		</div>
	);
}

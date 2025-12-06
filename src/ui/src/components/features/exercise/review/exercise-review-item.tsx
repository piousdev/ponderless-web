import { Check, ChevronDown, ChevronUp, SkipForward, X } from "lucide-react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { cn } from "@/lib/utils";
import type { ExerciseReviewItemProps } from "./review.types";

/**
 * Get status icon based on attempt status
 */
function getStatusIcon(status: string, score?: number | null) {
	if (status === "skipped") {
		return <SkipForward className="h-4 w-4 text-muted-foreground" />;
	}
	if (status === "completed") {
		// If score exists and > 0, it's correct
		if (score && score > 0) {
			return <Check className="h-4 w-4 text-green-600 dark:text-green-400" />;
		}
		// Score is 0, it's incorrect
		if (score === 0) {
			return <X className="h-4 w-4 text-red-600 dark:text-red-400" />;
		}
		// Score is null (open-ended), show neutral check
		return <Check className="h-4 w-4 text-blue-600 dark:text-blue-400" />;
	}
	return null;
}

/**
 * Get status color based on attempt status
 */
function getStatusColor(status: string, score?: number | null) {
	if (status === "skipped") return "border-muted";
	if (status === "completed") {
		if (score && score > 0) return "border-green-500/50";
		if (score === 0) return "border-red-500/50";
		return "border-blue-500/50";
	}
	return "border-muted";
}

/**
 * Exercise review item component.
 * Shows exercise result with expandable details.
 */
export function ExerciseReviewItem({
	exercise,
	index,
	isExpanded = false,
	onToggle,
	className,
}: ExerciseReviewItemProps) {
	const { attempt } = exercise;
	const status = attempt?.status ?? "in_progress";
	const score = attempt?.score;
	const pointsEarned = attempt?.pointsEarned ?? 0;
	const maxPoints = exercise.points;

	const statusIcon = getStatusIcon(status, score);
	const statusColor = getStatusColor(status, score);

	return (
		<Collapsible open={isExpanded} onOpenChange={onToggle ? () => onToggle() : undefined}>
			<div className={cn("rounded-lg border transition-colors", statusColor, className)}>
				<CollapsibleTrigger asChild>
					<button
						type="button"
						className="flex w-full items-center gap-4 p-4 text-left hover:bg-muted/30"
					>
						{/* Index */}
						<span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted text-sm font-medium">
							{index}
						</span>

						{/* Exercise info */}
						<div className="flex-1 min-w-0">
							<p className="font-medium truncate">{exercise.title}</p>
							<p className="text-sm text-muted-foreground capitalize">
								{exercise.exerciseType.replace("_", " ")}
							</p>
						</div>

						{/* Status and points */}
						<div className="flex items-center gap-3">
							{status === "completed" && (
								<span className="text-sm text-muted-foreground">
									{pointsEarned}/{maxPoints} pts
								</span>
							)}
							{statusIcon}
							{onToggle &&
								(isExpanded ? (
									<ChevronUp className="h-4 w-4 text-muted-foreground" />
								) : (
									<ChevronDown className="h-4 w-4 text-muted-foreground" />
								))}
						</div>
					</button>
				</CollapsibleTrigger>

				<CollapsibleContent>
					<div className="border-t p-4 space-y-4">
						{/* Instructions */}
						<div>
							<p className="text-sm font-medium text-muted-foreground">Instructions</p>
							<p className="mt-1 text-sm">{exercise.instructions}</p>
						</div>

						{/* Response (if available) */}
						{attempt?.response && (
							<div>
								<p className="text-sm font-medium text-muted-foreground">Your Response</p>
								<div className="mt-1 rounded-md bg-muted/50 p-3">
									{attempt.response.text && (
										<p className="text-sm whitespace-pre-wrap">{attempt.response.text}</p>
									)}
									{attempt.response.selectedOptionId && (
										<p className="text-sm">Selected option: {attempt.response.selectedOptionId}</p>
									)}
									{attempt.response.selectedOptionIds && (
										<p className="text-sm">
											Selected options: {attempt.response.selectedOptionIds.join(", ")}
										</p>
									)}
									{attempt.response.skipped && (
										<p className="text-sm text-muted-foreground italic">Skipped</p>
									)}
								</div>
							</div>
						)}

						{/* AI Feedback (if available) */}
						{attempt?.aiFeedback && (
							<div>
								<p className="text-sm font-medium text-muted-foreground">Feedback</p>
								<div className="mt-1 space-y-2">
									{attempt.aiFeedback.detailedFeedback && (
										<p className="text-sm">{attempt.aiFeedback.detailedFeedback}</p>
									)}
									{attempt.aiFeedback.strengths && attempt.aiFeedback.strengths.length > 0 && (
										<div>
											<p className="text-xs font-medium text-green-600 dark:text-green-400">
												Strengths
											</p>
											<ul className="mt-1 list-disc list-inside text-sm">
												{attempt.aiFeedback.strengths.map((s) => (
													<li key={s.slice(0, 50)}>{s}</li>
												))}
											</ul>
										</div>
									)}
									{attempt.aiFeedback.improvements &&
										attempt.aiFeedback.improvements.length > 0 && (
											<div>
												<p className="text-xs font-medium text-yellow-600 dark:text-yellow-400">
													Areas for improvement
												</p>
												<ul className="mt-1 list-disc list-inside text-sm">
													{attempt.aiFeedback.improvements.map((s) => (
														<li key={s.slice(0, 50)}>{s}</li>
													))}
												</ul>
											</div>
										)}
								</div>
							</div>
						)}

						{/* Explanation */}
						{exercise.content.explanation && (
							<div className="rounded-lg border border-blue-200 bg-blue-50 p-3 dark:border-blue-800 dark:bg-blue-950/30">
								<p className="text-xs font-medium text-blue-900 dark:text-blue-100">Explanation</p>
								<p className="mt-1 text-sm text-blue-800 dark:text-blue-200">
									{exercise.content.explanation}
								</p>
							</div>
						)}
					</div>
				</CollapsibleContent>
			</div>
		</Collapsible>
	);
}

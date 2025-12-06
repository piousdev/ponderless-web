"use client";

import { BookOpen, CheckCircle2, Clock, PlayCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import type { DailyAssignment, Difficulty } from "@/lib/api";
import { cn } from "@/lib/utils";
import type { DailyAssignmentCardProps } from "./daily-assignment-card.types";

/**
 * Format difficulty for display
 */
function formatDifficulty(difficulty: Difficulty): string {
	return difficulty.charAt(0).toUpperCase() + difficulty.slice(1);
}

/**
 * Get difficulty badge variant
 */
function getDifficultyVariant(
	difficulty: Difficulty
): "default" | "secondary" | "destructive" | "outline" {
	switch (difficulty) {
		case "easy":
			return "secondary";
		case "medium":
			return "default";
		case "hard":
			return "destructive";
		default:
			return "outline";
	}
}

/**
 * Calculate total estimated duration in minutes
 */
function getTotalDuration(assignments: readonly DailyAssignment[]): number {
	return Math.ceil(
		assignments.reduce((acc, a) => acc + a.exercise.estimatedDurationSeconds, 0) / 60
	);
}

/**
 * Displays today's daily assignment with progress and action button
 *
 * @example
 * ```tsx
 * <DailyAssignmentCard assignments={dailyResponse.assignments} />
 * ```
 */
export function DailyAssignmentCard({
	assignments = [],
	date: _date,
	loading = false,
	className,
}: DailyAssignmentCardProps) {
	if (loading) {
		return (
			<Card className={className}>
				<CardHeader className="p-4 pb-2 sm:p-6 sm:pb-2">
					<Skeleton className="h-4 w-28 sm:h-5 sm:w-32" />
				</CardHeader>
				<CardContent className="space-y-3 p-4 pt-0 sm:space-y-4 sm:p-6 sm:pt-0">
					<Skeleton className="h-3 w-36 sm:h-4 sm:w-48" />
					<Skeleton className="h-2 w-full" />
					<div className="flex gap-2">
						<Skeleton className="h-4 w-14 sm:h-5 sm:w-16" />
						<Skeleton className="h-4 w-16 sm:h-5 sm:w-20" />
					</div>
				</CardContent>
				<CardFooter className="p-4 pt-0 sm:p-6 sm:pt-0">
					<Skeleton className="h-8 w-full sm:h-9" />
				</CardFooter>
			</Card>
		);
	}

	// No assignments for today
	if (assignments.length === 0) {
		return (
			<Card className={cn("flex flex-col", className)}>
				<CardHeader className="p-4 pb-2 sm:p-6 sm:pb-2">
					<CardTitle className="flex items-center gap-2 text-sm font-medium sm:text-base">
						<BookOpen className="h-3 w-3 sm:h-4 sm:w-4" />
						Today&apos;s Practice
					</CardTitle>
				</CardHeader>
				<CardContent className="flex flex-1 flex-col items-center justify-center p-4 text-center sm:p-6">
					<CheckCircle2 className="mb-2 h-8 w-8 text-green-500 sm:h-10 sm:w-10" />
					<p className="text-sm font-medium sm:text-base">All done for today!</p>
					<p className="text-xs text-muted-foreground sm:text-sm">
						Great work! Come back tomorrow for more exercises.
					</p>
				</CardContent>
			</Card>
		);
	}

	const totalExercises = assignments.length;
	const completedCount = assignments.filter((a) => a.status === "completed").length;
	const allCompleted = completedCount === totalExercises;
	const hasStarted = completedCount > 0;
	const progressPercent = (completedCount / totalExercises) * 100;

	// Get the first incomplete assignment, or the first one if all complete
	const currentAssignment = assignments.find((a) => a.status === "pending") ?? assignments[0];
	if (!currentAssignment) {
		return null;
	}
	const { exercise, module } = currentAssignment;
	const estimatedMinutes = getTotalDuration(assignments);

	return (
		<Card className={cn("relative overflow-hidden", className)}>
			{/* Glassmorphism effect */}
			<div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent" />

			<CardHeader className="p-4 pb-2 sm:p-6 sm:pb-2">
				<CardTitle className="flex items-center justify-between text-sm font-medium sm:text-base">
					<span className="flex items-center gap-2">
						<BookOpen className="h-3 w-3 sm:h-4 sm:w-4" />
						Today&apos;s Practice
					</span>
					{allCompleted && (
						<Badge variant="default" className="bg-green-500 text-[10px] sm:text-xs">
							<CheckCircle2 className="mr-1 h-2 w-2 sm:h-3 sm:w-3" />
							Complete
						</Badge>
					)}
				</CardTitle>
			</CardHeader>
			<CardContent className="space-y-3 p-4 pt-0 sm:space-y-4 sm:p-6 sm:pt-0">
				<div>
					<p className="text-sm font-medium sm:text-base">{module.name}</p>
					<p className="text-xs text-muted-foreground sm:text-sm">{exercise.title}</p>
				</div>

				<div className="space-y-1.5 sm:space-y-2">
					<div className="flex justify-between text-xs sm:text-sm">
						<span className="text-muted-foreground">Progress</span>
						<span className="font-medium tabular-nums">
							{completedCount} / {totalExercises} exercises
						</span>
					</div>
					<Progress value={progressPercent} className="h-1.5 sm:h-2" />
				</div>

				<div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
					<Badge
						variant={getDifficultyVariant(exercise.difficulty)}
						className="text-[10px] sm:text-xs"
					>
						{formatDifficulty(exercise.difficulty)}
					</Badge>
					<Badge variant="outline" className="gap-1 text-[10px] sm:text-xs">
						<Clock className="h-2 w-2 sm:h-3 sm:w-3" />
						{estimatedMinutes} min
					</Badge>
					<Badge variant="outline" className="text-[10px] sm:text-xs">
						{totalExercises} exercises
					</Badge>
				</div>
			</CardContent>
			<CardFooter className="p-4 pt-0 sm:p-6 sm:pt-0">
				<Button
					className="h-8 w-full text-xs sm:h-9 sm:text-sm"
					disabled={allCompleted}
					asChild={!allCompleted}
				>
					{allCompleted ? (
						<span className="flex items-center gap-2">
							<CheckCircle2 className="h-3 w-3 sm:h-4 sm:w-4" />
							Completed
						</span>
					) : (
						<a href="/practice/daily">
							<PlayCircle className="mr-1.5 h-3 w-3 sm:mr-2 sm:h-4 sm:w-4" />
							{hasStarted ? "Continue Practice" : "Start Practice"}
						</a>
					)}
				</Button>
			</CardFooter>
		</Card>
	);
}

/**
 * ExerciseAnalytics Component
 *
 * Displays exercise completion metrics and charts
 */

import { BarChart3, CheckCircle, Percent, Target } from "lucide-react";
import { AdminStatCard } from "@/components/features/admin";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import type { AnalyticsQueryParams } from "../../analytics.types";
import { useExerciseAnalytics } from "../../hooks";

export interface ExerciseAnalyticsProps {
	readonly params?: AnalyticsQueryParams;
	readonly className?: string;
}

export function ExerciseAnalytics({ params, className }: ExerciseAnalyticsProps) {
	const { data, isLoading, error } = useExerciseAnalytics(params);

	if (isLoading) {
		return (
			<div className={cn("space-y-6", className)}>
				<div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
					<Skeleton className="h-32 rounded-lg" />
					<Skeleton className="h-32 rounded-lg" />
					<Skeleton className="h-32 rounded-lg" />
					<Skeleton className="h-32 rounded-lg" />
				</div>
				<div className="grid gap-4 md:grid-cols-2">
					<Skeleton className="h-64 rounded-lg" />
					<Skeleton className="h-64 rounded-lg" />
				</div>
			</div>
		);
	}

	if (error || !data) {
		return (
			<div
				className={cn("rounded-lg border border-destructive/50 bg-destructive/10 p-4", className)}
			>
				<p className="text-sm text-destructive">Failed to load exercise analytics</p>
			</div>
		);
	}

	const { summary, breakdown } = data;

	return (
		<div className={cn("space-y-6", className)}>
			{/* Summary Stats */}
			<div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
				<AdminStatCard
					label="Total Attempts"
					value={summary.totalAttempts}
					icon={Target}
					footer={<span className="text-xs text-muted-foreground">All exercise attempts</span>}
					testId="analytics-total-attempts"
				/>
				<AdminStatCard
					label="Completed"
					value={summary.completedAttempts}
					icon={CheckCircle}
					footer={<span className="text-xs text-muted-foreground">Successfully finished</span>}
					trend={summary.completedAttempts > 0 ? "up" : "neutral"}
					testId="analytics-completed-attempts"
				/>
				<AdminStatCard
					label="Completion Rate"
					value={`${summary.completionRate}%`}
					icon={Percent}
					footer={<span className="text-xs text-muted-foreground">Success rate</span>}
					trend={
						summary.completionRate >= 70 ? "up" : summary.completionRate >= 50 ? "neutral" : "down"
					}
					testId="analytics-completion-rate"
				/>
				<AdminStatCard
					label="Avg Score"
					value={summary.averageScore}
					icon={BarChart3}
					footer={<span className="text-xs text-muted-foreground">Out of 100</span>}
					testId="analytics-avg-score"
				/>
			</div>

			{/* Charts Row */}
			<div className="grid gap-4 md:grid-cols-2">
				{/* Daily Completions Chart */}
				<Card>
					<CardHeader>
						<CardTitle>Daily Activity</CardTitle>
						<CardDescription>Attempts and completions over time</CardDescription>
					</CardHeader>
					<CardContent>
						{breakdown.dailyCompletions.length > 0 ? (
							<div className="space-y-2">
								{breakdown.dailyCompletions.slice(-7).map((day) => (
									<div key={day.date} className="space-y-1">
										<div className="flex items-center justify-between text-sm">
											<span className="text-muted-foreground">
												{new Date(day.date).toLocaleDateString("nl-BE", {
													day: "numeric",
													month: "short",
												})}
											</span>
											<span className="text-muted-foreground">
												{day.completed}/{day.attempts}
											</span>
										</div>
										<div className="h-2 bg-muted rounded-full overflow-hidden">
											<div
												className="h-full bg-primary rounded-full transition-all"
												style={{
													width:
														day.attempts > 0 ? `${(day.completed / day.attempts) * 100}%` : "0%",
												}}
											/>
										</div>
									</div>
								))}
							</div>
						) : (
							<p className="text-sm text-muted-foreground text-center py-8">
								No activity data for this period
							</p>
						)}
					</CardContent>
				</Card>

				{/* Attempts by Type */}
				<Card>
					<CardHeader>
						<CardTitle>By Exercise Type</CardTitle>
						<CardDescription>Attempts distribution across types</CardDescription>
					</CardHeader>
					<CardContent>
						{breakdown.byType.length > 0 ? (
							<div className="space-y-3">
								{breakdown.byType.map((type) => {
									const percentage =
										summary.totalAttempts > 0
											? Math.round((type.attempts / summary.totalAttempts) * 100)
											: 0;
									return (
										<div key={type.exerciseType} className="space-y-1">
											<div className="flex items-center justify-between text-sm">
												<span className="capitalize">{type.exerciseType.replace(/_/g, " ")}</span>
												<span className="text-muted-foreground">
													{type.attempts} (avg: {Math.round(type.avgScore ?? 0)})
												</span>
											</div>
											<div className="h-2 bg-muted rounded-full overflow-hidden">
												<div
													className="h-full bg-primary rounded-full transition-all"
													style={{ width: `${percentage}%` }}
												/>
											</div>
										</div>
									);
								})}
							</div>
						) : (
							<p className="text-sm text-muted-foreground text-center py-8">
								No type data available
							</p>
						)}
					</CardContent>
				</Card>
			</div>

			{/* Top Exercises */}
			<Card>
				<CardHeader>
					<CardTitle>Top Exercises</CardTitle>
					<CardDescription>Most completed exercises in this period</CardDescription>
				</CardHeader>
				<CardContent>
					{breakdown.topExercises.length > 0 ? (
						<div className="space-y-3">
							{breakdown.topExercises.map((ex, index) => (
								<div
									key={ex.exerciseId}
									className="flex items-center justify-between py-2 border-b last:border-0"
								>
									<div className="flex items-center gap-3">
										<span className="text-lg font-bold text-muted-foreground w-6">{index + 1}</span>
										<span className="font-medium truncate max-w-[300px]">{ex.title}</span>
									</div>
									<div className="flex items-center gap-4 text-sm">
										<span className="text-muted-foreground">{ex.completions} completions</span>
										<span className="font-medium">Avg: {Math.round(ex.avgScore ?? 0)}%</span>
									</div>
								</div>
							))}
						</div>
					) : (
						<p className="text-sm text-muted-foreground text-center py-8">
							No exercise data for this period
						</p>
					)}
				</CardContent>
			</Card>
		</div>
	);
}

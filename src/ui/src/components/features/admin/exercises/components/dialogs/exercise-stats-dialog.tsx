/**
 * ExerciseStatsDialog - Display exercise performance statistics
 */

import { BarChart3, Clock, Target, TrendingUp, Users } from "lucide-react";
import { AdminStatCard } from "@/components/features/admin";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useExerciseStats } from "../../hooks";

interface ExerciseStatsDialogProps {
	readonly exerciseId: string | null;
	readonly open: boolean;
	readonly onOpenChange: (open: boolean) => void;
}

/**
 * Format seconds to human-readable duration
 */
function formatDuration(seconds: number | null): string {
	if (seconds === null || seconds === 0) return "—";
	if (seconds < 60) return `${seconds}s`;
	const mins = Math.floor(seconds / 60);
	const secs = seconds % 60;
	return secs > 0 ? `${mins}m ${secs}s` : `${mins}m`;
}

/**
 * Score distribution bar chart (simple)
 */
function ScoreDistributionChart({
	data,
}: {
	readonly data: ReadonlyArray<{ range: string; count: number }>;
}) {
	const maxCount = Math.max(...data.map((d) => d.count), 1);

	// Order ranges from highest to lowest
	const orderedRanges = ["90-100", "80-89", "70-79", "60-69", "50-59", "0-49"];
	const orderedData = orderedRanges.map((range) => {
		const found = data.find((d) => d.range === range);
		return { range, count: found?.count ?? 0 };
	});

	return (
		<div className="space-y-2">
			{orderedData.map(({ range, count }) => (
				<div key={range} className="flex items-center gap-3">
					<span className="w-16 text-sm text-muted-foreground">{range}</span>
					<div className="flex-1 h-4 bg-muted rounded-full overflow-hidden">
						<div
							className="h-full bg-primary rounded-full transition-all"
							style={{ width: `${(count / maxCount) * 100}%` }}
						/>
					</div>
					<span className="w-8 text-sm text-right">{count}</span>
				</div>
			))}
		</div>
	);
}

export function ExerciseStatsDialog({ exerciseId, open, onOpenChange }: ExerciseStatsDialogProps) {
	const { data, isLoading } = useExerciseStats(exerciseId ?? "", {
		enabled: !!exerciseId && open,
	});

	const stats = data?.data;

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
				<DialogHeader>
					<DialogTitle>Exercise Statistics</DialogTitle>
					<DialogDescription>
						{stats?.title ?? "Performance metrics and analytics"}
					</DialogDescription>
				</DialogHeader>

				{isLoading ? (
					<div className="space-y-4">
						<div className="grid gap-4 md:grid-cols-4">
							{[1, 2, 3, 4].map((i) => (
								<Skeleton key={i} className="h-24" />
							))}
						</div>
						<Skeleton className="h-48" />
					</div>
				) : stats ? (
					<div className="space-y-6">
						{/* Overview Stats */}
						<div className="grid gap-4 md:grid-cols-4">
							<AdminStatCard
								label="Total Attempts"
								value={stats.overview.totalAttempts.toLocaleString()}
								icon={Users}
								testId="stat-attempts"
							/>
							<AdminStatCard
								label="Completion Rate"
								value={`${stats.overview.completionRate}%`}
								icon={Target}
								testId="stat-completion"
							/>
							<AdminStatCard
								label="Avg Score"
								value={stats.overview.averageScore ? `${stats.overview.averageScore}%` : "—"}
								icon={TrendingUp}
								testId="stat-score"
							/>
							<AdminStatCard
								label="Avg Duration"
								value={formatDuration(stats.overview.averageDurationSeconds)}
								icon={Clock}
								testId="stat-duration"
							/>
						</div>

						{/* Score Distribution */}
						<Card>
							<CardHeader>
								<CardTitle className="flex items-center gap-2 text-base">
									<BarChart3 className="h-4 w-4" />
									Score Distribution
								</CardTitle>
							</CardHeader>
							<CardContent>
								{stats.scoreDistribution.length > 0 ? (
									<ScoreDistributionChart data={stats.scoreDistribution} />
								) : (
									<p className="text-sm text-muted-foreground text-center py-4">
										No score data available
									</p>
								)}
							</CardContent>
						</Card>

						{/* Feedback Summary */}
						<Card>
							<CardHeader>
								<CardTitle className="text-base">User Feedback</CardTitle>
							</CardHeader>
							<CardContent>
								<div className="grid gap-4 md:grid-cols-2">
									<div>
										<p className="text-sm text-muted-foreground">Total Feedback</p>
										<p className="text-2xl font-bold">{stats.feedback.totalFeedback}</p>
									</div>
									<div>
										<p className="text-sm text-muted-foreground">Average Rating</p>
										<p className="text-2xl font-bold">
											{stats.feedback.averageRating ? `${stats.feedback.averageRating}/5` : "—"}
										</p>
									</div>
								</div>
							</CardContent>
						</Card>

						{/* Recent Attempts */}
						{stats.recentAttempts.length > 0 && (
							<Card>
								<CardHeader>
									<CardTitle className="text-base">Recent Attempts</CardTitle>
								</CardHeader>
								<CardContent>
									<div className="space-y-3">
										{stats.recentAttempts.slice(0, 5).map((attempt) => (
											<div
												key={attempt.id}
												className="flex items-center justify-between py-2 border-b last:border-0"
											>
												<div className="flex items-center gap-3">
													<div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-xs font-medium">
														{attempt.score ?? "—"}
													</div>
													<div>
														<p className="text-sm font-medium">
															Score: {attempt.score ?? "In Progress"}
														</p>
														<p className="text-xs text-muted-foreground">
															{new Date(attempt.createdAt).toLocaleDateString()}
														</p>
													</div>
												</div>
												<span className="text-sm text-muted-foreground">
													{formatDuration(attempt.durationSeconds)}
												</span>
											</div>
										))}
									</div>
								</CardContent>
							</Card>
						)}
					</div>
				) : (
					<div className="text-center py-8">
						<p className="text-muted-foreground">No statistics available</p>
					</div>
				)}
			</DialogContent>
		</Dialog>
	);
}

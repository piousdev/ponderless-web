/**
 * FeedbackStats Component
 *
 * Displays feedback statistics overview cards with counts by type and status.
 */

import { AlertCircle, MessageCircle, MessageSquare, ThumbsUp } from "lucide-react";
import { AdminStatCard } from "@/components/features/admin";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import type { FeedbackStatsProps } from "../../feedback.types";
import { useFeedbackStats } from "../../hooks";

export function FeedbackStats({ className }: FeedbackStatsProps) {
	const { data: stats, isLoading, error } = useFeedbackStats();

	if (isLoading) {
		return (
			<div className={cn("grid gap-4 md:grid-cols-2 lg:grid-cols-4", className)}>
				<Skeleton key="skeleton-total" className="h-32 rounded-lg" />
				<Skeleton key="skeleton-pending" className="h-32 rounded-lg" />
				<Skeleton key="skeleton-exercise" className="h-32 rounded-lg" />
				<Skeleton key="skeleton-app" className="h-32 rounded-lg" />
			</div>
		);
	}

	if (error || !stats) {
		return (
			<div
				className={cn("rounded-lg border border-destructive/50 bg-destructive/10 p-4", className)}
			>
				<p className="text-sm text-destructive">Failed to load feedback statistics</p>
			</div>
		);
	}

	return (
		<div className={cn("grid gap-4 md:grid-cols-2 lg:grid-cols-4", className)}>
			<AdminStatCard
				label="Total Feedback"
				value={stats.summary.totalFeedback}
				icon={MessageCircle}
				footer={<span className="text-xs text-muted-foreground">All feedback items</span>}
				testId="feedback-total"
			/>
			<AdminStatCard
				label="Pending Review"
				value={stats.summary.pendingReview}
				icon={AlertCircle}
				footer={<span className="text-xs text-muted-foreground">Awaiting action</span>}
				trend={stats.summary.pendingReview > 10 ? "up" : "neutral"}
				testId="feedback-pending"
			/>
			<AdminStatCard
				label="Exercise Feedback"
				value={stats.exercise.total}
				icon={ThumbsUp}
				footer={
					<span className="text-xs text-muted-foreground">
						{stats.exercise.byStatus?.addressed ?? 0} addressed
					</span>
				}
				testId="feedback-exercise"
			/>
			<AdminStatCard
				label="App Feedback"
				value={stats.app.total}
				icon={MessageSquare}
				footer={
					<span className="text-xs text-muted-foreground">
						{stats.app.byStatus?.resolved ?? 0} resolved
					</span>
				}
				testId="feedback-app"
			/>
		</div>
	);
}

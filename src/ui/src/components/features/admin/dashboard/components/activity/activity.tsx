import { CheckCircle, MessageSquare, Star, UserPlus } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import type { ActivityItem } from "../../dashboard.types";
import { useDashboardActivity } from "../../hooks";

/**
 * Get icon for activity type
 */
function getActivityIcon(type: ActivityItem["type"]) {
	switch (type) {
		case "user_signup":
			return UserPlus;
		case "exercise_completion":
			return CheckCircle;
		case "exercise_feedback":
			return Star;
		case "app_feedback":
			return MessageSquare;
		default:
			return MessageSquare;
	}
}

/**
 * Get label for activity type
 */
function getActivityLabel(type: ActivityItem["type"]): string {
	switch (type) {
		case "user_signup":
			return "New User";
		case "exercise_completion":
			return "Completion";
		case "exercise_feedback":
			return "Feedback";
		case "app_feedback":
			return "App Feedback";
		default:
			return "Activity";
	}
}

/**
 * Get color classes for activity type
 */
function getActivityColor(type: ActivityItem["type"]): string {
	switch (type) {
		case "user_signup":
			return "text-blue-600 bg-blue-100 dark:text-blue-400 dark:bg-blue-900/30";
		case "exercise_completion":
			return "text-green-600 bg-green-100 dark:text-green-400 dark:bg-green-900/30";
		case "exercise_feedback":
			return "text-yellow-600 bg-yellow-100 dark:text-yellow-400 dark:bg-yellow-900/30";
		case "app_feedback":
			return "text-purple-600 bg-purple-100 dark:text-purple-400 dark:bg-purple-900/30";
		default:
			return "text-gray-600 bg-gray-100 dark:text-gray-400 dark:bg-gray-900/30";
	}
}

/**
 * Format activity details for display
 */
function formatActivityDetails(item: ActivityItem): string {
	const details = item.details;
	switch (item.type) {
		case "user_signup":
			return `${details.email || "Unknown"} signed up`;
		case "exercise_completion":
			return `Completed "${details.exerciseTitle || "exercise"}" with score ${details.score ?? "-"}`;
		case "exercise_feedback":
			return `Rated exercise ${details.rating ?? "-"}/5`;
		case "app_feedback":
			return `Submitted ${details.type || "feedback"}`;
		default:
			return "Activity occurred";
	}
}

/**
 * Format relative time
 */
function formatRelativeTime(timestamp: string): string {
	const date = new Date(timestamp);
	const now = new Date();
	const diffMs = now.getTime() - date.getTime();
	const diffMins = Math.floor(diffMs / (1000 * 60));
	const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
	const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

	if (diffMins < 1) return "Just now";
	if (diffMins < 60) return `${diffMins}m ago`;
	if (diffHours < 24) return `${diffHours}h ago`;
	if (diffDays < 7) return `${diffDays}d ago`;
	return date.toLocaleDateString();
}

/**
 * Activity item row component
 */
function ActivityRow({ item }: { readonly item: ActivityItem }) {
	const Icon = getActivityIcon(item.type);
	const colorClass = getActivityColor(item.type);

	return (
		<div className="flex items-start gap-3 py-3 border-b last:border-b-0">
			<div className={cn("rounded-full p-2", colorClass)}>
				<Icon className="h-4 w-4" />
			</div>
			<div className="flex-1 min-w-0">
				<div className="flex items-center gap-2">
					<span className="text-xs font-medium text-muted-foreground">
						{getActivityLabel(item.type)}
					</span>
					<span className="text-xs text-muted-foreground">
						{formatRelativeTime(item.timestamp)}
					</span>
				</div>
				<p className="text-sm truncate">{formatActivityDetails(item)}</p>
			</div>
		</div>
	);
}

/**
 * Loading skeleton for activity
 */
function ActivitySkeleton() {
	return (
		<div className="space-y-3">
			{Array.from({ length: 5 }).map((_, i) => (
				// biome-ignore lint/suspicious/noArrayIndexKey: Skeleton rows are static
				<div key={`activity-skeleton-${i}`} className="flex items-start gap-3 py-3">
					<Skeleton className="h-8 w-8 rounded-full" />
					<div className="flex-1 space-y-2">
						<Skeleton className="h-3 w-24" />
						<Skeleton className="h-4 w-full" />
					</div>
				</div>
			))}
		</div>
	);
}

/**
 * RecentActivity - Displays a feed of recent system activity
 *
 * Shows user signups, exercise completions, and feedback submissions.
 * Supports "Load more" pagination.
 */
export function RecentActivity() {
	const [page, setPage] = useState(1);
	const { data, isLoading, error, isFetching } = useDashboardActivity(page, 10);

	if (error) {
		return (
			<Card>
				<CardHeader>
					<CardTitle>Recent Activity</CardTitle>
				</CardHeader>
				<CardContent>
					<div className="text-sm text-destructive">Failed to load activity. Please try again.</div>
				</CardContent>
			</Card>
		);
	}

	return (
		<Card>
			<CardHeader>
				<CardTitle>Recent Activity</CardTitle>
			</CardHeader>
			<CardContent>
				{isLoading ? (
					<ActivitySkeleton />
				) : data?.activities.length === 0 ? (
					<p className="text-sm text-muted-foreground text-center py-8">
						No recent activity to display.
					</p>
				) : (
					<>
						<div className="divide-y">
							{data?.activities.map((item) => (
								<ActivityRow key={item.id} item={item} />
							))}
						</div>
						{data?.pagination.hasMore && (
							<div className="mt-4 flex justify-center">
								<Button
									variant="outline"
									size="sm"
									onClick={() => setPage((p) => p + 1)}
									disabled={isFetching}
								>
									{isFetching ? "Loading..." : "Load more"}
								</Button>
							</div>
						)}
					</>
				)}
			</CardContent>
		</Card>
	);
}

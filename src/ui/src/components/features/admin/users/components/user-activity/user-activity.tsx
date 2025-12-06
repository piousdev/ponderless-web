/**
 * UserActivity Component
 *
 * Displays a timeline of user activity events.
 */

import {
	Activity,
	Award,
	CheckCircle,
	Loader2,
	LogIn,
	Settings,
	Target,
	XCircle,
} from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useUserActivity } from "../../hooks";
import type { UserActivityItem } from "../../users.types";
import type { UserActivityProps } from "./user-activity.types";

/**
 * Activity type icons
 */
const activityIcons: Record<string, typeof Activity> = {
	login: LogIn,
	exercise_completed: CheckCircle,
	exercise_started: Target,
	streak_updated: Award,
	settings_changed: Settings,
	default: Activity,
};

/**
 * Format relative time
 */
function formatRelativeTime(dateString: string): string {
	const date = new Date(dateString);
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
 * Single activity item
 */
function ActivityItem({ item }: { readonly item: UserActivityItem }) {
	const Icon = activityIcons[item.type] ?? Activity;

	return (
		<div className="flex items-start gap-3 py-3">
			<div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted">
				<Icon className="h-4 w-4 text-muted-foreground" />
			</div>
			<div className="flex-1 space-y-1">
				<p className="text-sm">{item.description}</p>
				<p className="text-xs text-muted-foreground">{formatRelativeTime(item.createdAt)}</p>
			</div>
		</div>
	);
}

/**
 * Loading skeleton
 */
function ActivitySkeleton() {
	return (
		<div className="space-y-4">
			{Array.from({ length: 5 }).map((_, i) => (
				// biome-ignore lint/suspicious/noArrayIndexKey: Static skeleton
				<div key={i} className="flex items-start gap-3">
					<Skeleton className="h-8 w-8 rounded-full" />
					<div className="flex-1 space-y-2">
						<Skeleton className="h-4 w-3/4" />
						<Skeleton className="h-3 w-1/4" />
					</div>
				</div>
			))}
		</div>
	);
}

/**
 * UserActivity displays a timeline of user activity events
 */
export function UserActivity({ userId }: UserActivityProps) {
	const [page, setPage] = useState(1);
	const { data, isLoading, isFetching } = useUserActivity(userId, { page, limit: 20 });

	const activities = data?.data ?? [];
	const hasMore = data?.pagination?.hasMore ?? false;

	return (
		<Card>
			<CardHeader>
				<CardTitle className="flex items-center gap-2">
					<Activity className="h-5 w-5" />
					Recent Activity
				</CardTitle>
				<CardDescription>User's recent actions and events</CardDescription>
			</CardHeader>
			<CardContent>
				{isLoading ? (
					<ActivitySkeleton />
				) : activities.length === 0 ? (
					<div className="flex flex-col items-center justify-center py-8 text-center">
						<XCircle className="h-12 w-12 text-muted-foreground/50" />
						<p className="mt-2 text-sm text-muted-foreground">No activity recorded</p>
					</div>
				) : (
					<>
						<div className="divide-y">
							{activities.map((item) => (
								<ActivityItem key={item.id} item={item} />
							))}
						</div>
						{hasMore && (
							<div className="mt-4 flex justify-center">
								<Button
									variant="outline"
									size="sm"
									onClick={() => setPage((p) => p + 1)}
									disabled={isFetching}
								>
									{isFetching ? (
										<>
											<Loader2 className="mr-2 h-4 w-4 animate-spin" />
											Loading...
										</>
									) : (
										"Load More"
									)}
								</Button>
							</div>
						)}
					</>
				)}
			</CardContent>
		</Card>
	);
}

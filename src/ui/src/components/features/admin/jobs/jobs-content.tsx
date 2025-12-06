/**
 * JobsContent Component
 *
 * Main content component for the jobs admin page
 */

import { Calendar, RefreshCw, User } from "lucide-react";
import { useState } from "react";
import { AdminPageHeader, EmptyState } from "@/components/features/admin";
import { ErrorBoundary } from "@/components/features/common/error-boundary";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { QueryProvider } from "@/lib/query";
import { JobCard, RunJobDialog } from "./components";
import {
	useJobs,
	useRunDailyBatchForUser,
	useRunStreakUpdateForUser,
	useStartJob,
	useStopJob,
	useTriggerJob,
} from "./hooks";
import type { JobsContentProps } from "./jobs.types";

function JobsContentInner({ user: _user }: JobsContentProps) {
	const { data, isLoading, refetch, isRefetching } = useJobs();
	const triggerMutation = useTriggerJob();
	const startMutation = useStartJob();
	const stopMutation = useStopJob();
	const dailyBatchMutation = useRunDailyBatchForUser();
	const streakMutation = useRunStreakUpdateForUser();

	const [dialogJob, setDialogJob] = useState<string | null>(null);

	const isActionPending =
		triggerMutation.isPending || startMutation.isPending || stopMutation.isPending;

	const handleRunForUser = (userId: string) => {
		if (dialogJob === "daily-batch") {
			dailyBatchMutation.mutate(userId, {
				onSuccess: () => setDialogJob(null),
			});
		} else if (dialogJob === "streak-update") {
			streakMutation.mutate(userId, {
				onSuccess: () => setDialogJob(null),
			});
		}
	};

	const jobs = data?.jobs ?? [];

	return (
		<div className="space-y-6">
			<AdminPageHeader
				title="Background Jobs"
				description="Monitor and manage scheduled background jobs"
				testId="jobs-header"
				actions={
					<Button
						variant="outline"
						size="sm"
						onClick={() => refetch()}
						disabled={isRefetching}
						data-testid="refresh-jobs"
					>
						<RefreshCw className={`mr-2 h-4 w-4 ${isRefetching ? "animate-spin" : ""}`} />
						Refresh
					</Button>
				}
			/>

			{/* User-specific actions */}
			<Card>
				<CardHeader>
					<CardTitle className="text-base">Run for Specific User</CardTitle>
					<CardDescription>Run jobs for a specific user by their UUID</CardDescription>
				</CardHeader>
				<CardContent className="flex gap-2">
					<Button
						variant="outline"
						size="sm"
						onClick={() => setDialogJob("daily-batch")}
						data-testid="run-daily-batch-user"
					>
						<User className="mr-2 h-4 w-4" />
						Daily Batch
					</Button>
					<Button
						variant="outline"
						size="sm"
						onClick={() => setDialogJob("streak-update")}
						data-testid="run-streak-update-user"
					>
						<User className="mr-2 h-4 w-4" />
						Streak Update
					</Button>
				</CardContent>
			</Card>

			{/* Jobs list */}
			{isLoading ? (
				<div className="space-y-4">
					{[1, 2].map((i) => (
						<Card key={i}>
							<CardHeader className="pb-3">
								<div className="flex items-center justify-between">
									<Skeleton className="h-6 w-32" />
									<div className="flex gap-2">
										<Skeleton className="h-8 w-20" />
										<Skeleton className="h-8 w-16" />
									</div>
								</div>
							</CardHeader>
							<CardContent>
								<div className="grid grid-cols-4 gap-4">
									<Skeleton className="h-12 w-full" />
									<Skeleton className="h-12 w-full" />
									<Skeleton className="h-12 w-full" />
									<Skeleton className="h-12 w-full" />
								</div>
							</CardContent>
						</Card>
					))}
				</div>
			) : jobs.length === 0 ? (
				<EmptyState
					icon={Calendar}
					title="No jobs found"
					description="No scheduled jobs are configured for this application"
				/>
			) : (
				<div className="space-y-4">
					{jobs.map((job) => (
						<JobCard
							key={job.name}
							job={job}
							onTrigger={() => triggerMutation.mutate(job.name)}
							onStart={() => startMutation.mutate(job.name)}
							onStop={() => stopMutation.mutate(job.name)}
							isActionPending={isActionPending}
						/>
					))}
				</div>
			)}

			{/* Run for user dialog */}
			<RunJobDialog
				jobName={dialogJob ?? ""}
				open={!!dialogJob}
				onOpenChange={(open) => !open && setDialogJob(null)}
				onSubmit={handleRunForUser}
				isPending={dailyBatchMutation.isPending || streakMutation.isPending}
			/>
		</div>
	);
}

export function JobsContent(props: JobsContentProps) {
	return (
		<QueryProvider>
			<ErrorBoundary>
				<JobsContentInner {...props} />
			</ErrorBoundary>
		</QueryProvider>
	);
}

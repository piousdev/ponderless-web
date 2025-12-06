"use client";

import { useEffect } from "react";
import { ErrorBoundary } from "@/components/features/common";
import {
	ExerciseSessionPage,
	useActiveSession,
	useCreateSession,
} from "@/components/features/exercise";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useDailyAssignment } from "@/hooks";
import { QueryProvider } from "@/lib/query";
import type { DailyPracticeContentProps } from "./daily-practice-content.types";

/**
 * Skeleton loading state for daily practice page
 */
function DailyPracticeSkeleton() {
	return (
		<div className="flex min-h-screen flex-col">
			{/* Header skeleton */}
			<header className="sticky top-0 z-40 bg-background/95 backdrop-blur">
				<div className="container flex items-center gap-4 py-3">
					<div className="flex-1">
						<div className="flex items-center gap-4 rounded-lg bg-muted/50 px-4 py-3">
							<Skeleton className="h-4 w-12" />
							<Skeleton className="h-2 flex-1 rounded-full" />
						</div>
					</div>
					<Skeleton className="h-9 w-9 rounded-md" />
				</div>
			</header>
			{/* Content skeleton */}
			<main className="flex-1">
				<div className="container max-w-3xl space-y-6 py-6 sm:py-8">
					<div className="space-y-2">
						<Skeleton className="h-7 w-48" />
						<Skeleton className="h-5 w-full max-w-md" />
					</div>
					<Skeleton className="h-32 w-full rounded-lg" />
					<div className="flex justify-end gap-3">
						<Skeleton className="h-10 w-20" />
						<Skeleton className="h-10 w-32" />
					</div>
				</div>
			</main>
		</div>
	);
}

/**
 * Daily practice data component with session management
 */
function DailyPracticeData(_props: DailyPracticeContentProps) {
	const { data: dailyData, isLoading: dailyLoading, error: dailyError } = useDailyAssignment();
	const {
		data: activeSessionData,
		isLoading: activeLoading,
		error: activeError,
	} = useActiveSession({ entryPoint: "daily_assignment" });
	const createSession = useCreateSession();

	// Get pending exercise IDs from daily assignments
	const pendingExerciseIds =
		dailyData?.assignments?.filter((a) => a.status === "pending")?.map((a) => a.exercise.id) ?? [];

	const hasExercises = pendingExerciseIds.length > 0;
	const activeSession = activeSessionData?.session;

	// Auto-create session if we have exercises but no active session
	useEffect(() => {
		if (
			!dailyLoading &&
			!activeLoading &&
			hasExercises &&
			!activeSession &&
			!createSession.isPending &&
			!createSession.data
		) {
			createSession.mutate({
				exerciseIds: pendingExerciseIds,
				entryPoint: "daily_assignment",
				dailyAssignmentId: dailyData?.assignments?.[0]?.id,
			});
		}
	}, [
		dailyLoading,
		activeLoading,
		hasExercises,
		activeSession,
		createSession,
		pendingExerciseIds,
		dailyData?.assignments,
	]);

	// Loading state
	if (dailyLoading || activeLoading || createSession.isPending) {
		return <DailyPracticeSkeleton />;
	}

	// Error state
	if (dailyError || activeError || createSession.error) {
		const errorMessage =
			dailyError?.message ||
			activeError?.message ||
			createSession.error?.message ||
			"Failed to load daily practice";

		return (
			<div className="flex min-h-[400px] items-center justify-center">
				<div className="max-w-md text-center">
					<p className="text-lg font-medium text-destructive">Something went wrong</p>
					<p className="mt-2 text-sm text-muted-foreground">{errorMessage}</p>
					<Button variant="outline" className="mt-4" onClick={() => window.location.reload()}>
						Try Again
					</Button>
				</div>
			</div>
		);
	}

	// No exercises available
	if (!hasExercises && !activeSession) {
		return (
			<div className="flex min-h-[400px] items-center justify-center">
				<div className="max-w-md text-center">
					<p className="text-lg font-medium">All done for today!</p>
					<p className="mt-2 text-sm text-muted-foreground">
						You&apos;ve completed all your daily exercises. Come back tomorrow for more practice.
					</p>
					<Button variant="outline" className="mt-4" asChild>
						<a href="/dashboard">Back to Dashboard</a>
					</Button>
				</div>
			</div>
		);
	}

	// Get the session ID (either active or newly created)
	const sessionId = activeSession?.id ?? createSession.data?.session?.id;

	if (!sessionId) {
		return <DailyPracticeSkeleton />;
	}

	// Render the exercise session
	return (
		<ExerciseSessionPage
			sessionId={sessionId}
			entryPoint="daily_assignment"
			onComplete={() => {
				window.location.href = "/dashboard";
			}}
			onAbandon={() => {
				window.location.href = "/practice";
			}}
			onDashboard={() => {
				window.location.href = "/dashboard";
			}}
		/>
	);
}

/**
 * Daily practice content with QueryProvider and ErrorBoundary wrapper
 *
 * This component handles:
 * - Checking for active daily session
 * - Creating new session from daily assignments
 * - Rendering the exercise session page
 *
 * @example
 * ```astro
 * <DailyPracticeContent client:load user={user} />
 * ```
 */
export function DailyPracticeContent({ user }: DailyPracticeContentProps) {
	return (
		<ErrorBoundary>
			<QueryProvider>
				<DailyPracticeData user={user} />
			</QueryProvider>
		</ErrorBoundary>
	);
}

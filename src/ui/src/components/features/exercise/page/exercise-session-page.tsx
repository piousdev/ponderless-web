import { useCallback, useEffect, useRef, useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import type { AttemptResponse } from "../exercise.types";
import { useAnnouncer, useExerciseSession } from "../hooks";
import { SessionResults } from "../review";
import { ExerciseSidebar } from "../sidebar";
import { ExerciseView } from "./exercise-view";
import type { ExerciseSessionPageProps, StepProgress } from "./page.types";
import { SessionHeader } from "./session-header";

/**
 * Exercise session page component.
 * Orchestrates the full exercise session flow from start to completion.
 */
export function ExerciseSessionPage({
	sessionId,
	exerciseIds,
	entryPoint = "module_practice",
	moduleId,
	dailyAssignmentId,
	onComplete,
	onAbandon,
	onDashboard,
	className,
}: ExerciseSessionPageProps) {
	const [isPaused, setIsPaused] = useState(false);
	const [currentResponse, setCurrentResponse] = useState<AttemptResponse>({});
	const [stepProgress, setStepProgress] = useState<StepProgress | undefined>(undefined);
	const [elapsedSeconds, setElapsedSeconds] = useState(0);
	const { announce } = useAnnouncer();
	const prevIndexRef = useRef<number>(-1);
	const timerRef = useRef<NodeJS.Timeout | null>(null);

	// Fetch or create session
	const {
		session,
		exercises,
		currentExercise,
		currentIndex,
		isLoading,
		isSubmitting,
		error,
		submitAttempt,
		skipExercise,
		nextExercise,
		completeSession,
		abandonSession,
		hintsUsed,
		recordHintUsed,
	} = useExerciseSession({
		sessionId,
		exerciseIds: exerciseIds as string[],
		entryPoint,
		moduleId,
		dailyAssignmentId,
	});

	// Reset response and step progress when exercise changes
	useEffect(() => {
		setCurrentResponse({});
		setStepProgress(undefined);
	}, []);

	// Handle step progress changes from ExerciseView
	const handleStepProgressChange = useCallback((progress: StepProgress | undefined) => {
		setStepProgress(progress);
	}, []);

	// Announce progress changes for screen readers
	useEffect(() => {
		// Only announce when moving forward (not on initial load)
		if (prevIndexRef.current >= 0 && currentIndex > prevIndexRef.current && exercises.length > 0) {
			const exerciseNumber = currentIndex + 1;
			const totalExercises = exercises.length;
			announce(
				`Exercise ${exerciseNumber} of ${totalExercises}. ${currentExercise?.title || "Loading"}`
			);
		}
		prevIndexRef.current = currentIndex;
	}, [currentIndex, exercises.length, currentExercise?.title, announce]);

	// Timer for elapsed seconds
	useEffect(() => {
		if (session && session.status === "in_progress" && !isPaused) {
			timerRef.current = setInterval(() => {
				setElapsedSeconds((prev) => prev + 1);
			}, 1000);
		}
		return () => {
			if (timerRef.current) {
				clearInterval(timerRef.current);
			}
		};
	}, [session, isPaused]);

	const handleSubmit = useCallback(async () => {
		if (!currentExercise) return;
		await submitAttempt(currentExercise.id, currentResponse);
		nextExercise();
	}, [currentExercise, currentResponse, submitAttempt, nextExercise]);

	const handleSkip = useCallback(async () => {
		if (!currentExercise) return;
		await skipExercise(currentExercise.id);
		nextExercise();
	}, [currentExercise, skipExercise, nextExercise]);

	const handleUseHint = useCallback(() => {
		if (!currentExercise) return;
		recordHintUsed(currentExercise.id);
	}, [currentExercise, recordHintUsed]);

	const handlePauseToggle = useCallback(() => {
		setIsPaused((prev) => !prev);
	}, []);

	const handleAbandon = useCallback(async () => {
		await abandonSession();
		onAbandon?.();
	}, [abandonSession, onAbandon]);

	const handleComplete = useCallback(async () => {
		await completeSession();
		// Don't call onComplete here - let user see SessionResults first
		// onComplete will be called via handleContinue when user clicks Continue
	}, [completeSession]);

	const handleContinue = useCallback(() => {
		// Use onComplete since session is completed, fallback to onDashboard
		if (onComplete) {
			onComplete();
		} else {
			onDashboard?.();
		}
	}, [onComplete, onDashboard]);

	// Loading state - skeleton matching exercise structure
	if (isLoading) {
		return (
			<div className={cn("flex min-h-screen flex-col", className)}>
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
					<div className="container max-w-3xl py-6 sm:py-8 space-y-6">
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

	// Error state
	if (error) {
		return (
			<div className={cn("flex min-h-[400px] items-center justify-center", className)}>
				<div className="max-w-md text-center">
					<p className="text-lg font-medium text-destructive">Failed to load session</p>
					<p className="mt-2 text-sm text-muted-foreground">{error}</p>
				</div>
			</div>
		);
	}

	// No session
	if (!session) {
		return (
			<div className={cn("flex min-h-[400px] items-center justify-center", className)}>
				<p className="text-muted-foreground">No session found</p>
			</div>
		);
	}

	// Session complete - show results
	if (session.status === "completed" || session.status === "reviewing") {
		return (
			<div className={cn("container max-w-3xl py-8", className)}>
				<SessionResults
					session={session}
					exercises={exercises}
					onContinue={handleContinue}
					onRetry={undefined} // Could implement retry logic
				/>
			</div>
		);
	}

	// Active session - show exercise
	const isLastExercise = currentIndex >= exercises.length - 1;
	const currentHintsUsed = currentExercise ? (hintsUsed.get(currentExercise.id) ?? 0) : 0;

	return (
		<div className={cn("flex min-h-screen flex-col", className)}>
			{/* Header with progress */}
			<SessionHeader
				session={session}
				currentIndex={currentIndex}
				stepProgress={stepProgress}
				isPaused={isPaused}
				onPauseToggle={handlePauseToggle}
				onAbandon={handleAbandon}
			/>

			{/* Main content with sidebar layout */}
			<div className="flex flex-1">
				{/* Exercise content */}
				<main className="flex-1">
					<div className="container max-w-3xl py-6 sm:py-8 xl:mr-0 xl:ml-auto xl:pr-8">
						{currentExercise ? (
							<ExerciseView
								exercise={currentExercise}
								isLastExercise={isLastExercise}
								onSubmit={isLastExercise ? handleComplete : handleSubmit}
								onSkip={handleSkip}
								onUseHint={handleUseHint}
								hintsUsed={currentHintsUsed}
								isSubmitting={isSubmitting}
								submitDisabled={false}
								onStepProgressChange={handleStepProgressChange}
							/>
						) : (
							<div className="text-center text-muted-foreground">No exercise available</div>
						)}
					</div>
				</main>

				{/* Sidebar - renders desktop sidebar and mobile/tablet floating button */}
				{currentExercise && (
					<ExerciseSidebar
						exercise={currentExercise}
						session={session}
						currentIndex={currentIndex}
						totalExercises={exercises.length}
						elapsedSeconds={elapsedSeconds}
					/>
				)}
			</div>
		</div>
	);
}

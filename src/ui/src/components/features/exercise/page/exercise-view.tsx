import { useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { ExerciseControlsBar } from "../controls";
import type { AttemptResponse } from "../exercise.types";
import { ExerciseRenderer } from "../renderers";
import type { ExerciseViewProps, StepProgress } from "./page.types";

/**
 * Exercise view component.
 * Displays a single exercise with its renderer and controls.
 */
export function ExerciseView({
	exercise,
	isLastExercise,
	onSubmit,
	onSkip,
	onUseHint,
	hintsUsed,
	isSubmitting = false,
	submitDisabled = false,
	onStepProgressChange,
	className,
}: ExerciseViewProps) {
	const [response, setResponse] = useState<AttemptResponse>({});
	const titleRef = useRef<HTMLHeadingElement>(null);
	const prevExerciseIdRef = useRef<string | null>(null);

	// Calculate step progress for multi-step exercises
	const stepProgress = useMemo((): StepProgress | undefined => {
		const exerciseType = exercise.exerciseType;
		if (exerciseType === "causal_analysis") {
			// Causal analysis is dynamic - show actual progress based on stepResponses
			const stepResponses = response.stepResponses ?? [];
			const currentStepIndex = response.currentStepIndex ?? 0;
			// Step 0 is problem definition, subsequent steps are analysis
			// Show as "current analysis step / completed steps"
			if (stepResponses.length > 0) {
				return {
					current: currentStepIndex,
					total: stepResponses.length,
				};
			}
			// Before any steps, show 0/0
			return { current: 0, total: 0 };
		}
		if (exerciseType === "guided_analysis") {
			const steps = exercise.content.steps ?? [];
			const currentStepIndex = response.currentStepIndex ?? 0;
			if (steps.length > 0) {
				return {
					current: currentStepIndex + 1,
					total: steps.length,
				};
			}
		}
		return undefined;
	}, [
		exercise.exerciseType,
		exercise.content.steps,
		response.currentStepIndex,
		response.stepResponses,
	]);

	// Report step progress changes to parent
	useEffect(() => {
		onStepProgressChange?.(stepProgress);
	}, [stepProgress, onStepProgressChange]);

	// Focus management - move focus to title when exercise changes
	useEffect(() => {
		// Only focus on exercise change (not initial mount)
		if (prevExerciseIdRef.current && prevExerciseIdRef.current !== exercise.id) {
			// Use a small delay to ensure DOM is updated
			requestAnimationFrame(() => {
				titleRef.current?.focus();
			});
		}
		prevExerciseIdRef.current = exercise.id;
	}, [exercise.id]);

	// Reset response when exercise changes
	useEffect(() => {
		setResponse({});
	}, []);

	const handleResponseChange = (newResponse: AttemptResponse) => {
		setResponse(newResponse);
	};

	// Check if response is valid for submission
	const hasResponse = (() => {
		switch (exercise.exerciseType) {
			case "multiple_choice":
				return !!(
					response.selectedOptionId ||
					(response.selectedOptionIds && response.selectedOptionIds.length > 0)
				);
			case "open_ended":
			case "reflection":
				return !!(response.text && response.text.trim().length > 0);
			case "scenario":
				return !!(response.selectedOptionId || (response.text && response.text.trim().length > 0));
			case "ranking":
				return !!(response.orderedItemIds && response.orderedItemIds.length > 0);
			case "matching":
				return !!(response.matches && response.matches.length > 0);
			case "timed_decision":
				return !!response.selectedOptionId;
			case "causal_analysis":
				// Causal analysis signals completion dynamically via isComplete flag
				return response.isComplete === true;
			case "guided_analysis": {
				// Complete when all steps are done
				const steps = exercise.content.steps ?? [];
				const stepResponses = response.stepResponses ?? [];
				return stepResponses.length >= steps.length;
			}
			default:
				return false;
		}
	})();

	const hints = exercise.content.hints ?? [];

	return (
		<div className={cn("space-y-6", className)}>
			{/* Exercise header */}
			<div className="space-y-2">
				<h1
					ref={titleRef}
					tabIndex={-1}
					className="text-xl font-semibold sm:text-2xl outline-none focus-visible:outline-none"
				>
					{exercise.title}
				</h1>
				{exercise.instructionsShort && (
					<p className="text-muted-foreground">{exercise.instructionsShort}</p>
				)}
			</div>

			{/* Instructions */}
			{exercise.instructions && (
				<div className="rounded-lg border bg-muted/30 p-4">
					<p className="text-sm">{exercise.instructions}</p>
				</div>
			)}

			{/* Exercise renderer */}
			<div className="min-h-[200px]">
				<ExerciseRenderer
					exercise={exercise}
					response={response}
					onResponseChange={handleResponseChange}
					disabled={isSubmitting}
					showFeedback={false}
				/>
			</div>

			{/* Controls bar */}
			<ExerciseControlsBar
				onSubmit={onSubmit}
				onSkip={onSkip}
				isSubmitting={isSubmitting}
				submitDisabled={submitDisabled || !hasResponse}
				isLastExercise={isLastExercise}
				hints={hints}
				hintsUsed={hintsUsed}
				onUseHint={onUseHint}
				hintsDisabled={isSubmitting || hintsUsed >= hints.length}
			/>
		</div>
	);
}

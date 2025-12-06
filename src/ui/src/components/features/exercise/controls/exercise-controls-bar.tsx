import { cn } from "@/lib/utils";
import type { ExerciseControlsBarProps } from "./controls.types";
import { HintButton } from "./hint-button";
import { SubmitButton } from "./submit-button";

/**
 * Exercise controls bar.
 * Combines submit, skip, and hint controls in a unified bar.
 */
export function ExerciseControlsBar({
	onSubmit,
	onSkip,
	isSubmitting = false,
	submitDisabled = false,
	isLastExercise = false,
	submitText,
	hints = [],
	hintsUsed = 0,
	onUseHint,
	hintsDisabled = false,
	className,
}: ExerciseControlsBarProps) {
	const showHints = hints.length > 0 && onUseHint;

	return (
		<div
			className={cn(
				"flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between",
				className
			)}
		>
			{/* Left side - Hints */}
			<div className="flex-1">
				{showHints && (
					<HintButton
						hints={hints}
						hintsUsed={hintsUsed}
						onUseHint={onUseHint}
						disabled={hintsDisabled || isSubmitting}
					/>
				)}
			</div>

			{/* Right side - Submit/Skip */}
			<SubmitButton
				onSubmit={onSubmit}
				onSkip={onSkip}
				isSubmitting={isSubmitting}
				disabled={submitDisabled}
				isLastExercise={isLastExercise}
				submitText={submitText}
			/>
		</div>
	);
}

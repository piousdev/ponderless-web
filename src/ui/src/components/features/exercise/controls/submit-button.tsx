import { ArrowRight, Check, SkipForward } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { SubmitButtonProps } from "./controls.types";

/**
 * Submit button for exercise responses.
 * Shows different states based on submission progress and exercise position.
 */
export function SubmitButton({
	onSubmit,
	onSkip,
	isSubmitting = false,
	disabled = false,
	isLastExercise = false,
	submitText,
	className,
}: SubmitButtonProps) {
	// Determine button text
	const buttonText = submitText ?? (isLastExercise ? "Finish" : "Submit");
	const buttonIcon = isLastExercise ? (
		<Check className="h-4 w-4" />
	) : (
		<ArrowRight className="h-4 w-4" />
	);

	return (
		<div className={cn("flex items-center gap-3", className)}>
			{/* Skip button */}
			{onSkip && (
				<Button
					type="button"
					variant="ghost"
					onClick={onSkip}
					disabled={isSubmitting}
					className="text-muted-foreground"
				>
					<SkipForward className="mr-1 h-4 w-4" />
					Skip
				</Button>
			)}

			{/* Submit button */}
			<Button
				type="button"
				onClick={onSubmit}
				disabled={disabled || isSubmitting}
				className="min-w-[120px]"
			>
				{buttonText}
				{buttonIcon}
			</Button>
		</div>
	);
}

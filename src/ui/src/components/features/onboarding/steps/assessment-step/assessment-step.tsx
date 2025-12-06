import { ChevronLeft, Crosshair, Sparkles, Target, Timer, TrendingUp, Trophy } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { AssessmentStepProps } from "./assessment-step.types";

const ASSESSMENT_BENEFITS: readonly {
	readonly icon: typeof Crosshair;
	readonly title: string;
	readonly description: string;
}[] = [
	{
		icon: Crosshair,
		title: "Personalized content",
		description: "Exercises matched to where you are now",
	},
	{
		icon: TrendingUp,
		title: "Track real progress",
		description: "See how you improve from day one",
	},
	{
		icon: Target,
		title: "Targeted practice",
		description: "Focus on areas that need the most work",
	},
] as const;

const ASSESSMENT_DURATION_MINUTES = 5;

/**
 * Assessment step - Optional baseline assessment
 *
 * Offers users the opportunity to take a quick baseline assessment
 * to personalize their experience.
 */
export function AssessmentStep({
	existingData,
	onNext,
	onSkip,
	onBack,
	onStartAssessment,
	isSubmitting,
}: AssessmentStepProps) {
	const [isStarting, setIsStarting] = useState(false);

	const hasCompletedAssessment = Boolean(existingData?.assessmentCompletedAt);
	const hasSkippedAssessment = existingData?.assessmentSkipped === true;

	const handleStartAssessment = () => {
		setIsStarting(true);
		onStartAssessment?.();
	};

	const handleSkipAssessment = () => {
		onSkip();
	};

	// If already completed, show completion state
	if (hasCompletedAssessment) {
		return (
			<div className="flex flex-col items-center text-center space-y-8">
				{/* Success icon */}
				<div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-100 dark:bg-green-900/30">
					<Trophy className="h-8 w-8 text-green-600 dark:text-green-400" aria-hidden="true" />
				</div>

				{/* Success message */}
				<div className="space-y-2">
					<h2 className="text-2xl font-semibold tracking-tight text-green-900 dark:text-green-100">
						Assessment completed!
					</h2>
					<p className="text-muted-foreground max-w-md">
						Your personalized practice plan is ready.
					</p>
				</div>

				{/* Actions */}
				<div className="flex flex-col-reverse sm:flex-row gap-3 w-full max-w-sm pt-4">
					{onBack && (
						<Button onClick={onBack} variant="outline" disabled={isSubmitting} className="gap-2">
							<ChevronLeft className="h-4 w-4" aria-hidden="true" />
							Back
						</Button>
					)}
					<div className="flex flex-1 justify-end">
						<Button onClick={() => onNext({})} disabled={isSubmitting}>
							{isSubmitting ? "Finishing..." : "Complete setup"}
						</Button>
					</div>
				</div>
			</div>
		);
	}

	// If previously skipped, show option to take it now
	if (hasSkippedAssessment) {
		return (
			<div className="flex flex-col items-center text-center space-y-8">
				{/* Icon */}
				<div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-primary/10">
					<Sparkles className="h-7 w-7 text-primary" aria-hidden="true" />
				</div>

				{/* Header */}
				<div className="space-y-2">
					<h2 className="text-2xl font-semibold tracking-tight">Take the assessment?</h2>
					<p className="text-muted-foreground max-w-md">
						You previously skipped the assessment. Would you like to take it now for a more
						personalized experience?
					</p>
				</div>

				{/* Duration info */}
				<div className="flex items-center gap-2 text-sm text-muted-foreground">
					<Timer className="h-4 w-4" aria-hidden="true" />
					<span>Takes about {ASSESSMENT_DURATION_MINUTES} minutes</span>
				</div>

				{/* Actions */}
				<div className="flex flex-col-reverse sm:flex-row gap-3 w-full max-w-sm pt-4">
					{onBack && (
						<Button
							onClick={onBack}
							variant="outline"
							disabled={isSubmitting || isStarting}
							className="gap-2"
						>
							<ChevronLeft className="h-4 w-4" aria-hidden="true" />
							Back
						</Button>
					)}
					<div className="flex flex-1 flex-col sm:flex-row gap-3 sm:justify-end">
						<Button
							onClick={() => onNext({})}
							variant="ghost"
							disabled={isSubmitting || isStarting}
							className="text-muted-foreground"
						>
							Skip again
						</Button>
						<Button onClick={handleStartAssessment} disabled={isSubmitting || isStarting}>
							{isStarting ? "Starting..." : "Take assessment"}
						</Button>
					</div>
				</div>
			</div>
		);
	}

	// Default state - offer assessment
	return (
		<div className="flex flex-col items-center text-center space-y-8">
			{/* Icon */}
			<div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-primary/10">
				<Sparkles className="h-7 w-7 text-primary" aria-hidden="true" />
			</div>

			{/* Header */}
			<div className="space-y-2">
				<h2 className="text-2xl font-semibold tracking-tight">One last step (optional)</h2>
				<p className="text-muted-foreground max-w-md">
					Take a quick assessment to personalize your experience
				</p>
			</div>

			{/* Duration info */}
			<div className="flex items-center gap-2 text-sm text-muted-foreground">
				<Timer className="h-4 w-4" aria-hidden="true" />
				<span>Takes about {ASSESSMENT_DURATION_MINUTES} minutes</span>
			</div>

			{/* Benefits */}
			<div className="space-y-3 w-full max-w-md">
				{ASSESSMENT_BENEFITS.map((benefit) => {
					const IconComponent = benefit.icon;
					return (
						<div
							key={benefit.title}
							className="flex items-start gap-3 rounded-lg bg-muted/50 p-4 text-left"
						>
							<div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10">
								<IconComponent className="h-5 w-5 text-primary" aria-hidden="true" />
							</div>
							<div>
								<h4 className="font-medium text-sm">{benefit.title}</h4>
								<p className="text-xs text-muted-foreground">{benefit.description}</p>
							</div>
						</div>
					);
				})}
			</div>

			{/* Actions */}
			<div className="flex flex-col-reverse sm:flex-row gap-3 w-full max-w-sm pt-4">
				{onBack && (
					<Button
						onClick={onBack}
						variant="outline"
						disabled={isSubmitting || isStarting}
						className="gap-2"
					>
						<ChevronLeft className="h-4 w-4" aria-hidden="true" />
						Back
					</Button>
				)}
				<div className="flex flex-1 flex-col sm:flex-row gap-3 sm:justify-end">
					<Button
						onClick={handleSkipAssessment}
						variant="ghost"
						disabled={isSubmitting || isStarting}
						className="text-muted-foreground"
					>
						Skip for now
					</Button>
					<Button onClick={handleStartAssessment} disabled={isSubmitting || isStarting}>
						{isStarting ? "Starting..." : "Start assessment"}
					</Button>
				</div>
			</div>
		</div>
	);
}

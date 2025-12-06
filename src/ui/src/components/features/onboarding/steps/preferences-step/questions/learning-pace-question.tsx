import { Bell, ChevronLeft, Compass } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { LearningPace, OnboardingData } from "@/lib/api";
import { cn } from "@/lib/utils";

const LEARNING_PACE_OPTIONS: readonly {
	readonly value: LearningPace;
	readonly label: string;
	readonly description: string;
	readonly icon: typeof Compass;
}[] = [
	{
		value: "self_paced",
		label: "Self-paced",
		description: "Practice whenever you want",
		icon: Compass,
	},
	{
		value: "scheduled",
		label: "Scheduled",
		description: "Daily reminders at set times",
		icon: Bell,
	},
] as const;

interface LearningPaceQuestionProps {
	readonly existingData?: OnboardingData | null;
	readonly onNext: (data: Partial<OnboardingData>) => void;
	readonly onSkip: () => void;
	readonly onBack?: () => void;
	readonly isSubmitting?: boolean;
}

/**
 * Learning pace question - click to select and auto-advance
 */
export function LearningPaceQuestion({
	existingData,
	onNext,
	onSkip,
	onBack,
	isSubmitting,
}: LearningPaceQuestionProps) {
	const currentValue = existingData?.learningPace ?? null;

	const handleSelect = (value: LearningPace) => {
		if (isSubmitting) return;
		onNext({ learningPace: value });
	};

	return (
		<div className="flex flex-col items-center text-center space-y-8">
			{/* Question header */}
			<div className="space-y-2">
				<div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-primary/10">
					<Bell className="h-7 w-7 text-primary" aria-hidden="true" />
				</div>
				<h2 className="text-2xl font-semibold tracking-tight">Learning pace</h2>
				<p className="text-muted-foreground max-w-md">
					Do you want reminders or prefer to practice freely?
				</p>
			</div>

			{/* Options - click to select and advance */}
			<div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full max-w-lg">
				{LEARNING_PACE_OPTIONS.map((option) => {
					const IconComponent = option.icon;
					return (
						<button
							key={option.value}
							type="button"
							onClick={() => handleSelect(option.value)}
							disabled={isSubmitting}
							className={cn(
								"flex items-start gap-4 p-5 rounded-lg border-2 text-left transition-colors",
								"hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
								currentValue === option.value
									? "border-primary bg-primary/5"
									: "border-muted bg-background",
								isSubmitting && "opacity-50 cursor-not-allowed"
							)}
						>
							<IconComponent
								className={cn(
									"h-6 w-6 flex-shrink-0 mt-0.5",
									currentValue === option.value ? "text-primary" : "text-muted-foreground"
								)}
								aria-hidden="true"
							/>
							<div className="space-y-1">
								<span className="font-medium">{option.label}</span>
								<p className="text-xs text-muted-foreground">{option.description}</p>
							</div>
						</button>
					);
				})}
			</div>

			{/* Actions - only Back and Skip */}
			<div className="flex flex-col-reverse sm:flex-row gap-3 w-full max-w-sm pt-4">
				{onBack && (
					<Button onClick={onBack} variant="outline" disabled={isSubmitting} className="gap-2">
						<ChevronLeft className="h-4 w-4" aria-hidden="true" />
						Back
					</Button>
				)}
				<div className="flex flex-1 justify-end">
					<Button
						onClick={onSkip}
						variant="ghost"
						disabled={isSubmitting}
						className="text-muted-foreground"
					>
						Skip for now
					</Button>
				</div>
			</div>
		</div>
	);
}

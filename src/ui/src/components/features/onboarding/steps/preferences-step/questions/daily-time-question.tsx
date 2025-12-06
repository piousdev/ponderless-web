import { ChevronLeft, ChevronRight, Hourglass } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { OnboardingData } from "@/lib/api";
import { cn } from "@/lib/utils";

const TIME_OPTIONS = [
	{ value: 2, label: "2 min", description: "Quick session" },
	{ value: 5, label: "5 min", description: "Light practice" },
	{ value: 10, label: "10 min", description: "Balanced" },
	{ value: 15, label: "15 min", description: "Focused" },
	{ value: 30, label: "30 min", description: "Deep practice" },
] as const;

interface DailyTimeQuestionProps {
	readonly existingData?: OnboardingData | null;
	readonly onNext: (data: Partial<OnboardingData>) => void;
	readonly onSkip: () => void;
	readonly onBack?: () => void;
	readonly isSubmitting?: boolean;
}

/**
 * Daily time commitment question - click to select and auto-advance
 */
export function DailyTimeQuestion({
	existingData,
	onNext,
	onSkip,
	onBack,
	isSubmitting,
}: DailyTimeQuestionProps) {
	const currentValue = existingData?.availableTime ?? null;

	const handleSelect = (value: number) => {
		if (isSubmitting) return;
		onNext({ availableTime: value });
	};

	return (
		<div className="flex flex-col items-center text-center space-y-8">
			{/* Question header */}
			<div className="space-y-2">
				<div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-primary/10">
					<Hourglass className="h-7 w-7 text-primary" aria-hidden="true" />
				</div>
				<h2 className="text-2xl font-semibold tracking-tight">Daily time commitment</h2>
				<p className="text-muted-foreground max-w-md">How much time can you dedicate each day?</p>
			</div>

			{/* Time options - full width stacked buttons, click to select and advance */}
			<div className="flex flex-col gap-3 w-full max-w-md">
				{TIME_OPTIONS.map((option) => (
					<button
						key={option.value}
						type="button"
						onClick={() => handleSelect(option.value)}
						disabled={isSubmitting}
						className={cn(
							"flex items-center justify-between gap-3 p-4 rounded-lg border transition-colors",
							"hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
							currentValue === option.value
								? "border-primary bg-primary/5"
								: "border-muted bg-background",
							isSubmitting && "opacity-50 cursor-not-allowed"
						)}
					>
						<div className="flex items-center gap-3">
							<span className="text-lg font-semibold">{option.label}</span>
							<span className="text-sm text-muted-foreground">{option.description}</span>
						</div>
						<ChevronRight className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
					</button>
				))}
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

import { ChevronLeft, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { OnboardingData } from "@/lib/api";
import { cn } from "@/lib/utils";

type Difficulty = "easy" | "medium" | "hard" | "adaptive";

const DIFFICULTY_OPTIONS: readonly {
	readonly value: Difficulty;
	readonly label: string;
	readonly description: string;
}[] = [
	{ value: "easy", label: "Easy", description: "Start simple and build confidence" },
	{ value: "medium", label: "Medium", description: "Balanced challenge level" },
	{ value: "hard", label: "Hard", description: "Push your limits from the start" },
	{ value: "adaptive", label: "Adaptive", description: "Automatically adjusts to your level" },
] as const;

interface DifficultyQuestionProps {
	readonly existingData?: OnboardingData | null;
	readonly onNext: (data: Partial<OnboardingData>) => void;
	readonly onSkip: () => void;
	readonly onBack?: () => void;
	readonly isSubmitting?: boolean;
}

/**
 * Difficulty preference question - click to select and auto-advance
 */
export function DifficultyQuestion({
	existingData,
	onNext,
	onSkip,
	onBack,
	isSubmitting,
}: DifficultyQuestionProps) {
	const currentValue = (existingData?.preferredDifficulty as Difficulty) ?? null;

	const handleSelect = (value: Difficulty) => {
		if (isSubmitting) return;
		onNext({ preferredDifficulty: value });
	};

	return (
		<div className="flex flex-col items-center text-center space-y-8">
			{/* Question header */}
			<div className="space-y-2">
				<div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-primary/10">
					<SlidersHorizontal className="h-7 w-7 text-primary" aria-hidden="true" />
				</div>
				<h2 className="text-2xl font-semibold tracking-tight">Preferred difficulty</h2>
				<p className="text-muted-foreground max-w-md">
					Choose how challenging you want exercises to be
				</p>
			</div>

			{/* Options - click to select and advance */}
			<div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full max-w-lg">
				{DIFFICULTY_OPTIONS.map((option) => (
					<button
						key={option.value}
						type="button"
						onClick={() => handleSelect(option.value)}
						disabled={isSubmitting}
						className={cn(
							"flex flex-col gap-1 p-4 rounded-lg border-2 text-left transition-colors",
							"hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
							currentValue === option.value
								? "border-primary bg-primary/5"
								: "border-muted bg-background",
							isSubmitting && "opacity-50 cursor-not-allowed"
						)}
					>
						<span className="font-medium">{option.label}</span>
						<p className="text-xs text-muted-foreground">{option.description}</p>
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

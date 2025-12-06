import { ChevronLeft, FileText, Image, Layers } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { LearningStyle, OnboardingData } from "@/lib/api";
import { cn } from "@/lib/utils";

const LEARNING_STYLE_OPTIONS: readonly {
	readonly value: LearningStyle;
	readonly label: string;
	readonly description: string;
	readonly icon: typeof Image;
}[] = [
	{
		value: "visual",
		label: "Visual",
		description: "Prefer images and diagrams",
		icon: Image,
	},
	{
		value: "text",
		label: "Text-based",
		description: "Prefer reading instructions",
		icon: FileText,
	},
	{
		value: "mixed",
		label: "Mixed",
		description: "Combination of both styles",
		icon: Layers,
	},
] as const;

interface LearningStyleQuestionProps {
	readonly existingData?: OnboardingData | null;
	readonly onNext: (data: Partial<OnboardingData>) => void;
	readonly onSkip: () => void;
	readonly onBack?: () => void;
	readonly isSubmitting?: boolean;
}

/**
 * Learning style question - click to select and auto-advance
 */
export function LearningStyleQuestion({
	existingData,
	onNext,
	onSkip,
	onBack,
	isSubmitting,
}: LearningStyleQuestionProps) {
	const currentValue = existingData?.learningStyle ?? null;

	const handleSelect = (value: LearningStyle) => {
		if (isSubmitting) return;
		onNext({ learningStyle: value });
	};

	return (
		<div className="flex flex-col items-center text-center space-y-8">
			{/* Question header */}
			<div className="space-y-2">
				<div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-primary/10">
					<Image className="h-7 w-7 text-primary" aria-hidden="true" />
				</div>
				<h2 className="text-2xl font-semibold tracking-tight">Learning style</h2>
				<p className="text-muted-foreground max-w-md">How do you prefer to receive instructions?</p>
			</div>

			{/* Options - click to select and advance */}
			<div className="grid grid-cols-1 sm:grid-cols-3 gap-3 w-full max-w-lg">
				{LEARNING_STYLE_OPTIONS.map((option) => {
					const IconComponent = option.icon;
					return (
						<button
							key={option.value}
							type="button"
							onClick={() => handleSelect(option.value)}
							disabled={isSubmitting}
							className={cn(
								"flex flex-col items-center gap-3 p-5 rounded-lg border-2 transition-colors",
								"hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
								currentValue === option.value
									? "border-primary bg-primary/5"
									: "border-muted bg-background",
								isSubmitting && "opacity-50 cursor-not-allowed"
							)}
						>
							<IconComponent
								className={cn(
									"h-6 w-6",
									currentValue === option.value ? "text-primary" : "text-muted-foreground"
								)}
								aria-hidden="true"
							/>
							<div className="space-y-1">
								<span className="font-medium text-sm">{option.label}</span>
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

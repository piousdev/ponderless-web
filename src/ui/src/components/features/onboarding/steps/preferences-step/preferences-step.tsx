import {
	Bell,
	ChevronLeft,
	Compass,
	FileText,
	Hourglass,
	Image,
	Layers,
	SlidersHorizontal,
} from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Slider } from "@/components/ui/slider";
import type { LearningPace, LearningStyle } from "@/lib/api";
import { cn } from "@/lib/utils";
import type { PreferencesStepProps } from "./preferences-step.types";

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

const LEARNING_PACE_OPTIONS: readonly {
	readonly value: LearningPace;
	readonly label: string;
	readonly description: string;
	readonly icon: typeof Compass;
}[] = [
	{
		value: "self_paced",
		label: "Self-paced",
		description: "Train whenever you want",
		icon: Compass,
	},
	{
		value: "scheduled",
		label: "Scheduled",
		description: "Daily reminders at set times",
		icon: Bell,
	},
] as const;

const TIME_MARKS = [
	{ value: 2, label: "2 min" },
	{ value: 5, label: "5 min" },
	{ value: 10, label: "10 min" },
	{ value: 15, label: "15 min" },
	{ value: 30, label: "30 min" },
] as const;

/**
 * Preferences step - Set learning preferences
 *
 * Allows users to configure their daily time commitment,
 * preferred difficulty, learning style, and pace.
 */
export function PreferencesStep({
	existingData,
	onNext,
	onSkip,
	onBack,
	isSubmitting,
}: PreferencesStepProps) {
	const [dailyTime, setDailyTime] = useState<number>(existingData?.availableTime ?? 10);
	const [difficulty, setDifficulty] = useState<Difficulty>(
		(existingData?.preferredDifficulty as Difficulty) ?? "adaptive"
	);
	const [learningStyle, setLearningStyle] = useState<LearningStyle>(
		existingData?.learningStyle ?? "mixed"
	);
	const [learningPace, setLearningPace] = useState<LearningPace>(
		existingData?.learningPace ?? "self_paced"
	);

	const handleContinue = () => {
		onNext({
			availableTime: dailyTime,
			preferredDifficulty: difficulty,
			learningStyle,
			learningPace,
		});
	};

	return (
		<div className="flex flex-col space-y-8">
			{/* Daily time commitment */}
			<section className="space-y-4">
				<div className="space-y-1">
					<div className="flex items-center gap-2">
						<Hourglass className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
						<h3 className="font-medium">Daily time commitment</h3>
					</div>
					<p className="text-sm text-muted-foreground">How much time can you dedicate each day?</p>
				</div>

				<div className="space-y-4 px-1">
					<Slider
						value={[dailyTime]}
						onValueChange={(values) => {
							const value = values[0];
							if (value !== undefined) setDailyTime(value);
						}}
						min={2}
						max={30}
						step={1}
						disabled={isSubmitting}
						aria-label="Daily training time in minutes"
					/>
					<div className="flex justify-between text-xs text-muted-foreground">
						{TIME_MARKS.map((mark) => (
							<span
								key={mark.value}
								className={cn(dailyTime === mark.value && "text-primary font-medium")}
							>
								{mark.label}
							</span>
						))}
					</div>
					<p className="text-center text-lg font-semibold text-primary">
						{dailyTime} minutes per day
					</p>
				</div>
			</section>

			{/* Difficulty preference */}
			<section className="space-y-4">
				<div className="space-y-1">
					<div className="flex items-center gap-2">
						<SlidersHorizontal className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
						<h3 className="font-medium">Preferred difficulty</h3>
					</div>
					<p className="text-sm text-muted-foreground">
						Choose how challenging you want exercises to be.
					</p>
				</div>

				<RadioGroup
					value={difficulty}
					onValueChange={(value) => setDifficulty(value as Difficulty)}
					disabled={isSubmitting}
					className="grid grid-cols-2 gap-3"
				>
					{DIFFICULTY_OPTIONS.map((option) => (
						<Label
							key={option.value}
							htmlFor={`difficulty-${option.value}`}
							className={cn(
								"flex flex-col gap-1 p-4 rounded-lg border-2 cursor-pointer transition-colors",
								"hover:bg-muted/50",
								difficulty === option.value
									? "border-primary bg-primary/5"
									: "border-muted bg-background",
								isSubmitting && "opacity-50 cursor-not-allowed"
							)}
						>
							<div className="flex items-center gap-2">
								<RadioGroupItem value={option.value} id={`difficulty-${option.value}`} />
								<span className="font-medium">{option.label}</span>
							</div>
							<p className="text-xs text-muted-foreground pl-6">{option.description}</p>
						</Label>
					))}
				</RadioGroup>
			</section>

			{/* Learning style */}
			<section className="space-y-4">
				<div className="space-y-1">
					<div className="flex items-center gap-2">
						<Image className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
						<h3 className="font-medium">Learning style</h3>
					</div>
					<p className="text-sm text-muted-foreground">
						How do you prefer to receive instructions?
					</p>
				</div>

				<RadioGroup
					value={learningStyle}
					onValueChange={(value) => setLearningStyle(value as LearningStyle)}
					disabled={isSubmitting}
					className="grid grid-cols-3 gap-3"
				>
					{LEARNING_STYLE_OPTIONS.map((option) => {
						const IconComponent = option.icon;
						return (
							<Label
								key={option.value}
								htmlFor={`style-${option.value}`}
								className={cn(
									"flex flex-col items-center gap-2 p-4 rounded-lg border-2 cursor-pointer transition-colors text-center",
									"hover:bg-muted/50",
									learningStyle === option.value
										? "border-primary bg-primary/5"
										: "border-muted bg-background",
									isSubmitting && "opacity-50 cursor-not-allowed"
								)}
							>
								<RadioGroupItem
									value={option.value}
									id={`style-${option.value}`}
									className="sr-only"
								/>
								<IconComponent
									className={cn(
										"h-5 w-5",
										learningStyle === option.value ? "text-primary" : "text-muted-foreground"
									)}
									aria-hidden="true"
								/>
								<span className="font-medium text-sm">{option.label}</span>
								<p className="text-xs text-muted-foreground">{option.description}</p>
							</Label>
						);
					})}
				</RadioGroup>
			</section>

			{/* Learning pace */}
			<section className="space-y-4">
				<div className="space-y-1">
					<div className="flex items-center gap-2">
						<Bell className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
						<h3 className="font-medium">Learning pace</h3>
					</div>
					<p className="text-sm text-muted-foreground">
						Do you want reminders or prefer to train freely?
					</p>
				</div>

				<RadioGroup
					value={learningPace}
					onValueChange={(value) => setLearningPace(value as LearningPace)}
					disabled={isSubmitting}
					className="grid grid-cols-2 gap-3"
				>
					{LEARNING_PACE_OPTIONS.map((option) => {
						const IconComponent = option.icon;
						return (
							<Label
								key={option.value}
								htmlFor={`pace-${option.value}`}
								className={cn(
									"flex items-start gap-3 p-4 rounded-lg border-2 cursor-pointer transition-colors",
									"hover:bg-muted/50",
									learningPace === option.value
										? "border-primary bg-primary/5"
										: "border-muted bg-background",
									isSubmitting && "opacity-50 cursor-not-allowed"
								)}
							>
								<RadioGroupItem
									value={option.value}
									id={`pace-${option.value}`}
									className="mt-0.5"
								/>
								<div className="flex-1 space-y-1">
									<div className="flex items-center gap-2">
										<IconComponent
											className={cn(
												"h-4 w-4",
												learningPace === option.value ? "text-primary" : "text-muted-foreground"
											)}
											aria-hidden="true"
										/>
										<span className="font-medium">{option.label}</span>
									</div>
									<p className="text-xs text-muted-foreground">{option.description}</p>
								</div>
							</Label>
						);
					})}
				</RadioGroup>
			</section>

			{/* Actions */}
			<div className="flex flex-col-reverse sm:flex-row gap-3 pt-4">
				{onBack && (
					<Button onClick={onBack} variant="outline" disabled={isSubmitting} className="gap-2">
						<ChevronLeft className="h-4 w-4" aria-hidden="true" />
						Back
					</Button>
				)}
				<div className="flex flex-1 flex-col sm:flex-row gap-3 sm:justify-end">
					<Button
						onClick={onSkip}
						variant="ghost"
						disabled={isSubmitting}
						className="text-muted-foreground"
					>
						Skip for now
					</Button>
					<Button onClick={handleContinue} disabled={isSubmitting}>
						{isSubmitting ? "Saving..." : "Continue"}
					</Button>
				</div>
			</div>
		</div>
	);
}

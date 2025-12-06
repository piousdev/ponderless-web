import {
	BookOpen,
	Brain,
	Briefcase,
	ChevronLeft,
	CircleCheckBig,
	GraduationCap,
	Route,
	Smile,
	Trophy,
} from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import type { OutcomeGoal } from "@/lib/api";
import { cn } from "@/lib/utils";
import type { GoalsStepProps, OutcomeGoalOption } from "./goals-step.types";

const OUTCOME_GOALS: readonly OutcomeGoalOption[] = [
	{
		id: "improve_focus",
		label: "Better Decisions",
		description: "Move from ambiguity to confident action",
		icon: "checkbig",
	},
	{
		id: "brain_fitness",
		label: "Clear Thinking",
		description: "Generate, analyze, and execute with clarity",
		icon: "route",
	},
	{
		id: "academic",
		label: "Academic Success",
		description: "Excel in studies and exams",
		icon: "graduation",
	},
	{
		id: "professional",
		label: "Professional Growth",
		description: "Make better decisions at work",
		icon: "briefcase",
	},
	{
		id: "compete",
		label: "Challenge Yourself",
		description: "Compete and track your rankings",
		icon: "trophy",
	},
	{
		id: "fun",
		label: "Just for Fun",
		description: "Enjoy the journey from thought to action",
		icon: "smile",
	},
] as const;

const iconMap = {
	checkbig: CircleCheckBig,
	route: Route,
	graduation: GraduationCap,
	briefcase: Briefcase,
	trophy: Trophy,
	smile: Smile,
	brain: Brain,
	book: BookOpen,
} as const;

/**
 * Goals step - Select learning modules and outcomes
 *
 * Allows users to select which skill modules they want to focus on
 * and what outcomes they're hoping to achieve.
 */
export function GoalsStep({
	modules,
	isLoadingModules,
	existingData,
	onNext,
	onSkip,
	onBack,
	isSubmitting,
}: GoalsStepProps) {
	// Initialize from existing data
	const [selectedModules, setSelectedModules] = useState<Set<string>>(
		new Set(existingData?.goals ?? [])
	);
	const [selectedOutcomes, setSelectedOutcomes] = useState<Set<string>>(
		new Set(existingData?.outcomeGoals ?? [])
	);

	const toggleModule = (moduleId: string) => {
		setSelectedModules((prev) => {
			const next = new Set(prev);
			if (next.has(moduleId)) {
				next.delete(moduleId);
			} else {
				next.add(moduleId);
			}
			return next;
		});
	};

	const toggleOutcome = (outcomeId: string) => {
		setSelectedOutcomes((prev) => {
			const next = new Set(prev);
			if (next.has(outcomeId)) {
				next.delete(outcomeId);
			} else {
				next.add(outcomeId);
			}
			return next;
		});
	};

	const handleContinue = () => {
		onNext({
			goals: Array.from(selectedModules),
			outcomeGoals: Array.from(selectedOutcomes) as OutcomeGoal[],
		});
	};

	const hasSelections = selectedModules.size > 0 || selectedOutcomes.size > 0;

	return (
		<div className="flex flex-col space-y-8">
			{/* Module selection */}
			<section className="space-y-4">
				<div className="space-y-1">
					<h3 className="font-medium">Which skills do you want to develop?</h3>
					<p className="text-sm text-muted-foreground">
						Select the areas you'd like to focus on. You can change this later.
					</p>
				</div>

				{isLoadingModules ? (
					<div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
						{[1, 2, 3, 4, 5, 6].map((i) => (
							<Skeleton key={i} className="h-20 rounded-lg" />
						))}
					</div>
				) : modules && modules.length > 0 ? (
					<div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
						{modules.map((module) => {
							const isSelected = selectedModules.has(module.id);
							const IconComponent = module.icon
								? (iconMap[module.icon as keyof typeof iconMap] ?? Brain)
								: Brain;

							return (
								<button
									key={module.id}
									type="button"
									onClick={() => toggleModule(module.id)}
									disabled={isSubmitting}
									className={cn(
										"flex flex-col items-center justify-center gap-2 p-4 rounded-lg border-2 transition-colors",
										"hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
										isSelected ? "border-primary bg-primary/5" : "border-muted bg-background"
									)}
									aria-pressed={isSelected}
								>
									<IconComponent
										className={cn("h-6 w-6", isSelected ? "text-primary" : "text-muted-foreground")}
										aria-hidden="true"
									/>
									<span
										className={cn(
											"text-sm font-medium text-center",
											isSelected ? "text-primary" : "text-foreground"
										)}
									>
										{module.name}
									</span>
								</button>
							);
						})}
					</div>
				) : (
					<p className="text-sm text-muted-foreground italic">
						No modules available. You can set this up later in settings.
					</p>
				)}
			</section>

			{/* Outcome goals */}
			<section className="space-y-4">
				<div className="space-y-1">
					<h3 className="font-medium">What are you hoping to achieve?</h3>
					<p className="text-sm text-muted-foreground">
						Select all that apply. This helps us personalize your experience.
					</p>
				</div>

				<div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
					{OUTCOME_GOALS.map((outcome) => {
						const isSelected = selectedOutcomes.has(outcome.id);
						const IconComponent = iconMap[outcome.icon as keyof typeof iconMap] ?? Brain;

						return (
							<label
								key={outcome.id}
								htmlFor={`outcome-${outcome.id}`}
								className={cn(
									"flex items-start gap-3 p-4 rounded-lg border-2 cursor-pointer transition-colors",
									"hover:bg-muted/50",
									isSelected ? "border-primary bg-primary/5" : "border-muted bg-background",
									isSubmitting && "opacity-50 cursor-not-allowed"
								)}
							>
								<Checkbox
									id={`outcome-${outcome.id}`}
									checked={isSelected}
									onCheckedChange={() => toggleOutcome(outcome.id)}
									disabled={isSubmitting}
									className="mt-0.5"
								/>
								<div className="flex-1 space-y-1">
									<div className="flex items-center gap-2">
										<IconComponent
											className={cn(
												"h-4 w-4",
												isSelected ? "text-primary" : "text-muted-foreground"
											)}
											aria-hidden="true"
										/>
										<span
											className={cn("font-medium", isSelected ? "text-primary" : "text-foreground")}
										>
											{outcome.label}
										</span>
									</div>
									<p className="text-xs text-muted-foreground">{outcome.description}</p>
								</div>
							</label>
						);
					})}
				</div>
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
						{isSubmitting ? "Saving..." : hasSelections ? "Continue" : "Skip and continue"}
					</Button>
				</div>
			</div>
		</div>
	);
}

"use client";

import { Check, ChevronRight, Circle, Loader2 } from "lucide-react";
import { useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import type {
	OnboardingChecklistItem,
	OnboardingChecklistProps,
} from "./onboarding-checklist.types";

const ONBOARDING_STEPS: readonly { readonly id: string; readonly label: string }[] = [
	{ id: "welcome", label: "Welcome" },
	{ id: "goals", label: "Set your goals" },
	{ id: "preferences", label: "Customize preferences" },
	{ id: "assessment", label: "Take assessment" },
] as const;

/**
 * Displays onboarding progress checklist for the dashboard
 *
 * Shows completed/pending steps and allows users to resume onboarding.
 *
 * @example
 * ```tsx
 * <OnboardingChecklist
 *   data={onboardingData}
 *   currentStep={2}
 *   onResume={() => window.location.href = '/onboarding'}
 * />
 * ```
 */
export function OnboardingChecklist({
	data,
	currentStep = 0,
	loading = false,
	onResume,
	className,
}: OnboardingChecklistProps) {
	const checklistItems = useMemo<readonly OnboardingChecklistItem[]>(() => {
		return ONBOARDING_STEPS.map((step, index) => {
			// Determine completion based on step
			let completed = false;

			switch (step.id) {
				case "welcome":
					// Welcome is complete if we've moved past step 0
					completed = currentStep > 0;
					break;
				case "goals":
					// Goals is complete if goals array has items
					completed = data ? Array.isArray(data.goals) && data.goals.length > 0 : false;
					break;
				case "preferences":
					// Preferences complete if any preference is set
					completed = data
						? data.availableTime !== undefined ||
							data.preferredDifficulty !== undefined ||
							data.learningStyle !== undefined ||
							data.learningPace !== undefined
						: false;
					break;
				case "assessment":
					// Assessment complete if completed or explicitly skipped
					completed = data
						? Boolean(data.assessmentCompletedAt) || data.assessmentSkipped === true
						: false;
					break;
			}

			return {
				id: step.id,
				label: step.label,
				completed,
				current: index === currentStep,
			};
		});
	}, [data, currentStep]);

	const completedCount = checklistItems.filter((item) => item.completed).length;
	const progressPercent = (completedCount / ONBOARDING_STEPS.length) * 100;

	if (loading) {
		return (
			<Card className={cn("relative overflow-hidden", className)}>
				<CardHeader className="pb-2">
					<Skeleton className="h-5 w-40" />
					<Skeleton className="h-4 w-56" />
				</CardHeader>
				<CardContent className="space-y-4">
					<Skeleton className="h-2 w-full" />
					<div className="space-y-2">
						{[1, 2, 3, 4].map((i) => (
							<div key={i} className="flex items-center gap-3">
								<Skeleton className="h-5 w-5 rounded-full" />
								<Skeleton className="h-4 w-32" />
							</div>
						))}
					</div>
					<Skeleton className="h-9 w-full" />
				</CardContent>
			</Card>
		);
	}

	return (
		<Card className={cn("relative overflow-hidden", className)}>
			{/* Glassmorphism effect */}
			<div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/5 to-transparent" />

			<CardHeader className="pb-2">
				<CardTitle className="text-base font-semibold">Complete your setup</CardTitle>
				<CardDescription className="text-sm">
					{completedCount} of {ONBOARDING_STEPS.length} steps completed
				</CardDescription>
			</CardHeader>
			<CardContent className="space-y-4">
				{/* Progress bar */}
				<Progress value={progressPercent} className="h-2" aria-label="Onboarding progress" />

				{/* Checklist items */}
				<ul className="space-y-2" aria-label="Onboarding checklist">
					{checklistItems.map((item) => (
						<li
							key={item.id}
							className={cn(
								"flex items-center gap-3 text-sm",
								item.completed && "text-muted-foreground",
								item.current && !item.completed && "font-medium"
							)}
						>
							{item.completed ? (
								<div className="flex h-5 w-5 items-center justify-center rounded-full bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400">
									<Check className="h-3 w-3" aria-hidden="true" />
								</div>
							) : item.current ? (
								<div className="flex h-5 w-5 items-center justify-center rounded-full bg-primary/10 text-primary">
									<Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
								</div>
							) : (
								<div className="flex h-5 w-5 items-center justify-center">
									<Circle className="h-4 w-4 text-muted-foreground/50" aria-hidden="true" />
								</div>
							)}
							<span>
								{item.label}
								{item.completed && <span className="sr-only">(completed)</span>}
								{item.current && !item.completed && <span className="sr-only">(current step)</span>}
							</span>
						</li>
					))}
				</ul>

				{/* Resume button */}
				{onResume && completedCount < ONBOARDING_STEPS.length && (
					<Button onClick={onResume} className="w-full gap-2" size="sm">
						Resume setup
						<ChevronRight className="h-4 w-4" aria-hidden="true" />
					</Button>
				)}
			</CardContent>
		</Card>
	);
}

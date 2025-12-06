import type { User } from "better-auth";
import { useMemo } from "react";
import { TopProgressBar } from "@/components/features/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { useModulesProgress, useOnboarding } from "@/hooks";
import { QueryProvider } from "@/lib/query";
import { OnboardingFlow } from "./flow";

interface OnboardingPageContentProps {
	readonly user: User;
	readonly previewMode?: boolean;
}

/**
 * Inner component that uses hooks (must be inside QueryProvider)
 */
function OnboardingPageContentInner({ user, previewMode = false }: OnboardingPageContentProps) {
	const { data: onboardingData, isLoading: isLoadingOnboarding } = useOnboarding();
	const { data: modulesProgressData, isLoading: isLoadingModules } = useModulesProgress();

	// Extract modules from progress data
	const modules = useMemo(() => {
		if (!modulesProgressData?.progress) return undefined;
		return modulesProgressData.progress.map((p) => p.module);
	}, [modulesProgressData]);

	const handleComplete = () => {
		// Redirect to dashboard after onboarding is complete
		window.location.href = "/dashboard";
	};

	if (isLoadingOnboarding) {
		return (
			<div className="min-h-screen">
				{/* Indeterminate progress bar at top */}
				<TopProgressBar progress={0} indeterminate />

				{/* Skeleton matching welcome step layout */}
				<div className="flex min-h-screen flex-col items-center justify-center p-4 pt-8 sm:p-6 md:p-8">
					<div className="w-full max-w-xl">
						<div className="flex flex-col items-center text-center space-y-8">
							{/* Greeting skeleton */}
							<div className="space-y-3 w-full flex flex-col items-center">
								<Skeleton className="h-8 w-48" />
								<Skeleton className="h-4 w-full max-w-md" />
								<Skeleton className="h-4 w-3/4 max-w-md" />
							</div>

							{/* Value propositions skeleton */}
							<div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full max-w-lg">
								{[1, 2, 3, 4].map((i) => (
									<div key={i} className="flex items-start gap-3 p-4 rounded-lg bg-muted/50">
										<Skeleton className="h-9 w-9 rounded-md flex-shrink-0" />
										<div className="space-y-2 flex-1">
											<Skeleton className="h-4 w-24" />
											<Skeleton className="h-3 w-full" />
										</div>
									</div>
								))}
							</div>

							{/* Actions skeleton */}
							<div className="flex flex-col sm:flex-row gap-3 w-full max-w-sm pt-4">
								<Skeleton className="h-11 flex-1" />
								<Skeleton className="h-11 w-28" />
							</div>
						</div>
					</div>
				</div>
			</div>
		);
	}

	// Convert old step index to new position format
	// For now, we treat each section as having one question
	const initialPosition =
		onboardingData?.currentStep !== undefined
			? { sectionIndex: onboardingData.currentStep, questionIndex: 0 }
			: undefined;

	return (
		<OnboardingFlow
			user={user}
			existingData={previewMode ? null : (onboardingData?.data ?? null)}
			modules={modules}
			isLoadingModules={isLoadingModules}
			onComplete={handleComplete}
			initialPosition={previewMode ? undefined : initialPosition}
			previewMode={previewMode}
		/>
	);
}

/**
 * OnboardingPageContent - React island wrapper for the onboarding page
 *
 * This component handles data fetching via hooks and provides
 * the data to the OnboardingFlow component.
 * Includes QueryProvider for use as a standalone React island.
 */
export function OnboardingPageContent({ user, previewMode }: OnboardingPageContentProps) {
	return (
		<QueryProvider>
			<OnboardingPageContentInner user={user} previewMode={previewMode} />
		</QueryProvider>
	);
}

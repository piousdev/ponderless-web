import { useCallback, useMemo, useState } from "react";
import { useCompleteOnboarding, useUpdateOnboarding } from "@/hooks";
import type { OnboardingData } from "@/lib/api";
import type { OnboardingPosition, OnboardingSection } from "../shell";
import { Shell } from "../shell";
import {
	AssessmentStep,
	DailyTimeQuestion,
	DifficultyQuestion,
	GoalsStep,
	LearningPaceQuestion,
	LearningStyleQuestion,
	WelcomeStep,
} from "../steps";
import type { OnboardingFlowProps, OnboardingFlowState } from "./flow.types";

/**
 * Onboarding sections with their questions.
 * Each section can have one or more questions.
 * Questions are click-and-go (auto-advance on selection).
 */
const ONBOARDING_SECTIONS: readonly OnboardingSection[] = [
	{
		id: "welcome",
		title: "Welcome to Ponderless",
		questions: [{ id: "greeting" }],
	},
	{
		id: "goals",
		title: "Set your goals",
		questions: [{ id: "select-modules" }],
	},
	{
		id: "preferences",
		title: "Your preferences",
		questions: [
			{ id: "daily-time" },
			{ id: "difficulty" },
			{ id: "learning-style" },
			{ id: "learning-pace" },
		],
	},
	{
		id: "assessment",
		title: "Quick assessment",
		questions: [{ id: "baseline" }],
	},
] as const;

/**
 * Get total number of questions across all sections
 */
function getTotalQuestions(sections: readonly OnboardingSection[]): number {
	return sections.reduce((sum, s) => sum + s.questions.length, 0);
}

/**
 * Clamp a position to valid bounds within sections
 */
function clampPosition(
	sections: readonly OnboardingSection[],
	position: OnboardingPosition
): OnboardingPosition {
	// Clamp section index to valid range
	const maxSectionIndex = sections.length - 1;
	const sectionIndex = Math.max(0, Math.min(position.sectionIndex, maxSectionIndex));

	// Clamp question index to valid range for this section
	const section = sections[sectionIndex];
	const maxQuestionIndex = section ? section.questions.length - 1 : 0;
	const questionIndex = Math.max(0, Math.min(position.questionIndex, maxQuestionIndex));

	return { sectionIndex, questionIndex };
}

/**
 * Get flat index from position (for comparison/progress)
 */
function positionToIndex(
	sections: readonly OnboardingSection[],
	position: OnboardingPosition
): number {
	// Clamp position to valid bounds first
	const clampedPosition = clampPosition(sections, position);

	let index = 0;
	for (let i = 0; i < clampedPosition.sectionIndex; i++) {
		const section = sections[i];
		if (section) {
			index += section.questions.length;
		}
	}
	return index + clampedPosition.questionIndex;
}

/**
 * OnboardingFlow - Controller component for the onboarding process
 *
 * Manages the multi-step onboarding wizard, handles data persistence,
 * and coordinates transitions between questions.
 */
export function OnboardingFlow({
	user,
	existingData,
	modules,
	isLoadingModules,
	onComplete,
	initialPosition = { sectionIndex: 0, questionIndex: 0 },
	previewMode = false,
}: OnboardingFlowProps) {
	// Clamp initial position to valid bounds to handle old/invalid saved data
	const clampedInitialPosition = clampPosition(ONBOARDING_SECTIONS, initialPosition);

	const [state, setState] = useState<OnboardingFlowState>({
		position: clampedInitialPosition,
		pendingData: {},
	});

	const updateOnboarding = useUpdateOnboarding();
	const completeOnboarding = useCompleteOnboarding();

	const isSubmitting = updateOnboarding.isPending || completeOnboarding.isPending;

	// Merge existing data with pending changes
	const mergedData = useMemo<OnboardingData | null>(() => {
		if (!existingData && Object.keys(state.pendingData).length === 0) {
			return null;
		}
		return {
			...existingData,
			...state.pendingData,
		} as OnboardingData;
	}, [existingData, state.pendingData]);

	const totalQuestions = getTotalQuestions(ONBOARDING_SECTIONS);
	const currentIndex = positionToIndex(ONBOARDING_SECTIONS, state.position);
	const isLastQuestion = currentIndex === totalQuestions - 1;

	const handleNext = useCallback(
		async (stepData?: Partial<OnboardingData>) => {
			const newPendingData = stepData ? { ...state.pendingData, ...stepData } : state.pendingData;

			// Update pending data in state
			setState((prev) => ({
				...prev,
				pendingData: newPendingData,
			}));

			// Persist to server (skip in preview mode)
			if (!previewMode && stepData && Object.keys(stepData).length > 0) {
				try {
					await updateOnboarding.mutateAsync({
						step: currentIndex,
						data: stepData,
					});
				} catch {
					// Error is handled by the mutation, toast will show
					return;
				}
			}

			// Check if this is the last question
			if (isLastQuestion) {
				if (previewMode) {
					// In preview mode, just go back to start
					setState((prev) => ({
						...prev,
						position: { sectionIndex: 0, questionIndex: 0 },
						pendingData: {},
					}));
				} else {
					try {
						await completeOnboarding.mutateAsync();
						onComplete?.();
					} catch {
						// Error is handled by the mutation
					}
				}
			} else {
				// Move to next question
				setState((prev) => {
					const { sectionIndex, questionIndex } = prev.position;
					const currentSection = ONBOARDING_SECTIONS[sectionIndex];

					// If more questions in current section
					if (currentSection && questionIndex < currentSection.questions.length - 1) {
						return {
							...prev,
							position: { sectionIndex, questionIndex: questionIndex + 1 },
						};
					}

					// Move to next section
					return {
						...prev,
						position: { sectionIndex: sectionIndex + 1, questionIndex: 0 },
					};
				});
			}
		},
		[
			currentIndex,
			state.pendingData,
			updateOnboarding,
			completeOnboarding,
			onComplete,
			isLastQuestion,
			previewMode,
		]
	);

	const handleSkip = useCallback(async () => {
		// Skip saves the current step without data (skip in preview mode)
		if (!previewMode) {
			try {
				await updateOnboarding.mutateAsync({
					step: currentIndex,
					data: {},
				});
			} catch {
				// Error handled by mutation
				return;
			}
		}

		// Check if this is the last question
		if (isLastQuestion) {
			if (previewMode) {
				// In preview mode, just go back to start
				setState((prev) => ({
					...prev,
					position: { sectionIndex: 0, questionIndex: 0 },
					pendingData: {},
				}));
			} else {
				try {
					await completeOnboarding.mutateAsync();
					onComplete?.();
				} catch {
					// Error handled by mutation
				}
			}
		} else {
			// Move to next question
			setState((prev) => {
				const { sectionIndex, questionIndex } = prev.position;
				const currentSection = ONBOARDING_SECTIONS[sectionIndex];

				if (currentSection && questionIndex < currentSection.questions.length - 1) {
					return {
						...prev,
						position: { sectionIndex, questionIndex: questionIndex + 1 },
					};
				}

				return {
					...prev,
					position: { sectionIndex: sectionIndex + 1, questionIndex: 0 },
				};
			});
		}
	}, [currentIndex, updateOnboarding, completeOnboarding, onComplete, isLastQuestion, previewMode]);

	const handleBack = useCallback(() => {
		setState((prev) => {
			const { sectionIndex, questionIndex } = prev.position;

			// If not first question in section
			if (questionIndex > 0) {
				return {
					...prev,
					position: { sectionIndex, questionIndex: questionIndex - 1 },
				};
			}

			// If not first section, go to last question of previous section
			if (sectionIndex > 0) {
				const prevSection = ONBOARDING_SECTIONS[sectionIndex - 1];
				if (prevSection) {
					return {
						...prev,
						position: {
							sectionIndex: sectionIndex - 1,
							questionIndex: prevSection.questions.length - 1,
						},
					};
				}
			}

			// Already at start
			return prev;
		});
	}, []);

	const handleStartAssessment = useCallback(() => {}, []);

	const canGoBack = currentIndex > 0;

	const renderQuestion = () => {
		const { sectionIndex, questionIndex } = state.position;
		const currentSection = ONBOARDING_SECTIONS[sectionIndex];
		if (!currentSection) return null;
		const currentQuestion = currentSection.questions[questionIndex];

		const commonProps = {
			onNext: handleNext,
			onSkip: handleSkip,
			onBack: canGoBack ? handleBack : undefined,
			isSubmitting,
			existingData: mergedData,
		};

		switch (currentSection.id) {
			case "welcome":
				return <WelcomeStep {...commonProps} userName={user.name ?? undefined} />;
			case "goals":
				return <GoalsStep {...commonProps} modules={modules} isLoadingModules={isLoadingModules} />;
			case "preferences":
				// Render the specific preference question based on questionIndex
				switch (currentQuestion?.id) {
					case "daily-time":
						return <DailyTimeQuestion {...commonProps} />;
					case "difficulty":
						return <DifficultyQuestion {...commonProps} />;
					case "learning-style":
						return <LearningStyleQuestion {...commonProps} />;
					case "learning-pace":
						return <LearningPaceQuestion {...commonProps} />;
					default:
						return null;
				}
			case "assessment":
				return <AssessmentStep {...commonProps} onStartAssessment={handleStartAssessment} />;
			default:
				return null;
		}
	};

	return (
		<>
			{previewMode && (
				<div className="fixed top-0 left-0 right-0 z-[60] bg-amber-500 text-amber-950 text-center py-2 text-sm font-medium">
					Admin Preview Mode — Changes will not be saved
					<a href="/dashboard" className="ml-4 underline hover:no-underline">
						Exit Preview
					</a>
				</div>
			)}
			<Shell
				sections={ONBOARDING_SECTIONS}
				position={state.position}
				allowNavigation={false}
				className={previewMode ? "pt-10" : undefined}
			>
				{renderQuestion()}
			</Shell>
		</>
	);
}

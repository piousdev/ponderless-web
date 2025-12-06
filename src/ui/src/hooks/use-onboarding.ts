import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
	CompleteOnboardingResponse,
	OnboardingData,
	ProfileResponse,
	UpdateOnboardingResponse,
} from "@/lib/api";
import { apiClient } from "@/lib/api";

/**
 * Query key for onboarding/profile data
 */
export const onboardingQueryKey = ["onboarding"] as const;
export const profileQueryKey = ["profile"] as const;

/**
 * Onboarding step configuration
 */
export const ONBOARDING_STEPS = [
	{ id: "welcome", title: "Welcome", description: "Let's get started" },
	{ id: "goals", title: "Goals", description: "What do you want to achieve?" },
	{ id: "preferences", title: "Preferences", description: "How do you like to learn?" },
	{ id: "assessment", title: "Assessment", description: "Find your starting point" },
] as const;

/**
 * Total number of onboarding steps
 */
export const TOTAL_ONBOARDING_STEPS = ONBOARDING_STEPS.length;

/**
 * Options for the useOnboarding hook
 */
export interface UseOnboardingOptions {
	readonly enabled?: boolean;
}

/**
 * Onboarding state derived from profile
 */
export interface OnboardingStatus {
	readonly currentStep: number;
	readonly isCompleted: boolean;
	readonly completedAt: string | null;
	readonly data: OnboardingData | null;
	readonly progress: number;
}

/**
 * Hook to fetch current onboarding state
 *
 * @example
 * ```tsx
 * const { data, isLoading } = useOnboarding();
 *
 * if (data?.isCompleted) {
 *   return <Dashboard />;
 * }
 * return <OnboardingFlow currentStep={data?.currentStep ?? 0} />;
 * ```
 */
export function useOnboarding(options?: UseOnboardingOptions) {
	return useQuery({
		queryKey: onboardingQueryKey,
		queryFn: async (): Promise<OnboardingStatus> => {
			const response = await apiClient.get<ProfileResponse>("/users/me/profile");
			const profile = response.profile;

			return {
				currentStep: profile.onboardingStep,
				isCompleted: profile.onboardingCompletedAt !== null,
				completedAt: profile.onboardingCompletedAt,
				data: profile.onboardingData,
				progress: Math.min((profile.onboardingStep / TOTAL_ONBOARDING_STEPS) * 100, 100),
			};
		},
		staleTime: 60 * 1000, // 1 minute
		gcTime: 5 * 60 * 1000, // 5 minutes
		enabled: options?.enabled ?? true,
	});
}

/**
 * Input for updating onboarding
 */
export interface UpdateOnboardingInput {
	readonly step?: number;
	readonly data?: Partial<OnboardingData>;
}

/**
 * Hook to update onboarding step and data
 *
 * @example
 * ```tsx
 * const { mutate: updateOnboarding, isPending } = useUpdateOnboarding();
 *
 * const handleNext = () => {
 *   updateOnboarding({
 *     step: currentStep + 1,
 *     data: { goals: selectedGoals },
 *   });
 * };
 * ```
 */
export function useUpdateOnboarding() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: async (input: UpdateOnboardingInput): Promise<UpdateOnboardingResponse> => {
			return apiClient.patch<UpdateOnboardingResponse>("/users/me/profile/onboarding", input);
		},
		onSuccess: (data) => {
			// Update the cached onboarding state
			queryClient.setQueryData(onboardingQueryKey, {
				currentStep: data.onboarding.onboardingStep,
				isCompleted: data.onboarding.onboardingCompletedAt !== null,
				completedAt: data.onboarding.onboardingCompletedAt,
				data: data.onboarding.onboardingData,
				progress: Math.min((data.onboarding.onboardingStep / TOTAL_ONBOARDING_STEPS) * 100, 100),
			} satisfies OnboardingStatus);

			// Invalidate profile query to keep in sync
			queryClient.invalidateQueries({ queryKey: profileQueryKey });
		},
	});
}

/**
 * Hook to mark onboarding as complete
 *
 * @example
 * ```tsx
 * const { mutate: completeOnboarding, isPending } = useCompleteOnboarding();
 *
 * const handleFinish = () => {
 *   completeOnboarding(undefined, {
 *     onSuccess: () => navigate('/dashboard'),
 *   });
 * };
 * ```
 */
export function useCompleteOnboarding() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: async (): Promise<CompleteOnboardingResponse> => {
			return apiClient.post<CompleteOnboardingResponse>("/users/me/profile/onboarding/complete");
		},
		onSuccess: (data) => {
			// Update the cached onboarding state
			queryClient.setQueryData(
				onboardingQueryKey,
				(old: OnboardingStatus | undefined) =>
					({
						currentStep: old?.currentStep ?? TOTAL_ONBOARDING_STEPS,
						isCompleted: true,
						completedAt: data.completedAt ?? new Date().toISOString(),
						data: old?.data ?? null,
						progress: 100,
					}) satisfies OnboardingStatus
			);

			// Invalidate profile query to keep in sync
			queryClient.invalidateQueries({ queryKey: profileQueryKey });
		},
	});
}

/**
 * Hook to skip current onboarding step
 *
 * @example
 * ```tsx
 * const { mutate: skipStep, isPending } = useSkipOnboardingStep();
 *
 * <Button variant="ghost" onClick={() => skipStep()}>
 *   Skip for now
 * </Button>
 * ```
 */
export function useSkipOnboardingStep() {
	const queryClient = useQueryClient();
	const { mutate: updateOnboarding, ...rest } = useUpdateOnboarding();

	return {
		...rest,
		mutate: (options?: { onSuccess?: () => void; onError?: (error: Error) => void }) => {
			const currentState = queryClient.getQueryData<OnboardingStatus>(onboardingQueryKey);
			const nextStep = (currentState?.currentStep ?? 0) + 1;

			updateOnboarding(
				{ step: nextStep },
				{
					onSuccess: () => options?.onSuccess?.(),
					onError: (error) => options?.onError?.(error as Error),
				}
			);
		},
	};
}

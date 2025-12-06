// Utility hooks

export {
	achievementsQueryKey,
	type UseAchievementsOptions,
	useAllAchievements,
	useEarnedAchievements,
	useInProgressAchievements,
} from "./use-achievements";
export {
	dailyAssignmentQueryKey,
	type UseDailyAssignmentOptions,
	useDailyAssignment,
} from "./use-daily-assignment";
export {
	exerciseQueryKey,
	type UseExerciseOptions,
	type UseExercisesOptions,
	useExercise,
	useExercises,
} from "./use-exercise";
export {
	exerciseSessionQueryKey,
	type UseActiveSessionOptions,
	type UseExerciseSessionOptions,
	type UseExerciseSessionsOptions,
	useActiveSession,
	useCreateExerciseSession,
	useExerciseSession,
	useExerciseSessions,
	useUpdateExerciseSession,
} from "./use-exercise-session";
export { useIsMobile } from "./use-mobile";
export {
	moduleProgressQueryKey,
	modulesProgressQueryKey,
	type UseModuleProgressOptions,
	type UseModulesProgressOptions,
	useModuleProgress,
	useModulesProgress,
} from "./use-module-progress";
export {
	monthlyStatsQueryKey,
	type UseMonthlyStatsOptions,
	useMonthlyStats,
} from "./use-monthly-stats";
export {
	notificationsQueryKey,
	type UseNotificationsOptions,
	type UseUnreadCountOptions,
	useMarkAllNotificationsRead,
	useMarkNotificationRead,
	useNotifications,
	useUnreadCount,
} from "./use-notifications";
export {
	ONBOARDING_STEPS,
	type OnboardingStatus,
	onboardingQueryKey,
	profileQueryKey,
	TOTAL_ONBOARDING_STEPS,
	type UpdateOnboardingInput,
	type UseOnboardingOptions,
	useCompleteOnboarding,
	useOnboarding,
	useSkipOnboardingStep,
	useUpdateOnboarding,
} from "./use-onboarding";
export {
	type SecuritySettings,
	type SetPasswordInput,
	securitySettingsQueryKey,
	type UseSecuritySettingsOptions,
	useSecuritySettings,
	useSetPassword,
} from "./use-security-settings";
export {
	sessionsQueryKey,
	type UseSessionsOptions,
	useRevokeAllSessions,
	useRevokeSession,
	useSessions,
} from "./use-sessions";
export {
	statsOverviewQueryKey,
	type UseStatsOverviewOptions,
	useStatsOverview,
} from "./use-stats-overview";
// Dashboard data hooks
export {
	streakQueryKey,
	type UseStreakOptions,
	useStreak,
} from "./use-streak";
export {
	isPremiumUser,
	subscriptionQueryKey,
	type UseSubscriptionOptions,
	useSubscription,
} from "./use-subscription";
export {
	type UseWeeklyStatsOptions,
	useWeeklyStats,
	weeklyStatsQueryKey,
} from "./use-weekly-stats";

// Admin Shared Components

export type {
	AITemplate,
	AITemplateDeleteDialogProps,
	AITemplateDetailResponse,
	AITemplateFilters,
	AITemplateFormDialogProps,
	AITemplateMutationResponse,
	AITemplatesContentProps,
	AITemplatesListProps,
	AITemplatesListResponse,
	AnswerClassification,
	ClassificationRules,
	CreateAITemplateData,
	ExerciseType as AITemplateExerciseType,
	PaginationInfo as AITemplatePaginationInfo,
	PaginationParams as AITemplatePaginationParams,
	StepConfig,
	UpdateAITemplateData,
} from "./ai-templates";
export {
	AITemplateDeleteDialog,
	AITemplateFormDialog,
	AITemplatesContent,
	AITemplatesList,
	ANSWER_CLASSIFICATIONS,
	aiTemplateQueryKeys,
	EXERCISE_TYPES as AI_TEMPLATE_EXERCISE_TYPES,
	useAITemplate,
	useAITemplates,
	useCreateAITemplate,
	useDeleteAITemplate,
	useRequestDeleteConfirmation,
	useUpdateAITemplate,
} from "./ai-templates";
export type { AnalyticsContentProps } from "./analytics";
export { AnalyticsContent, ExerciseAnalytics, RevenueAnalytics, UserAnalytics } from "./analytics";
export type {
	AuditLogContentProps,
	AuditLogDetailDialogProps,
	AuditLogEntry,
	AuditLogFilters,
	AuditLogListProps,
	AuditLogListResponse,
	AuditLogStats,
	AuditLogStatsCardsProps,
	AuditLogStatsResponse,
} from "./audit-log";
export {
	AuditLogContent,
	AuditLogDetailDialog,
	AuditLogList,
	AuditLogStatsCards,
	auditLogQueryKeys,
	useAuditLogActions,
	useAuditLogEntry,
	useAuditLogResourceTypes,
	useAuditLogStats,
	useAuditLogs,
} from "./audit-log";
export type { BulkAction, BulkActionBarProps } from "./bulk-action-bar";
export { BulkActionBar } from "./bulk-action-bar";
export type { ConfirmDialogProps } from "./confirm-dialog";
export { ConfirmDialog } from "./confirm-dialog";
export type {
	AdminDataTableProps,
	ColumnDef,
	PaginationState,
	SortDirection,
	SortState,
} from "./data-table";
export { AdminDataTable } from "./data-table";
export type { AdminEmptyStateProps } from "./empty-state";
// Re-export EmptyState for use in other admin modules
export { AdminEmptyState, AdminEmptyState as EmptyState } from "./empty-state";
export type {
	Difficulty,
	Exercise,
	ExerciseDetailProps,
	ExercisesContentProps,
	ExerciseType,
} from "./exercises";
export { ExerciseStatsDialog, ExercisesContent, ExercisesList } from "./exercises";
export type {
	CreateFeatureFlagData,
	FeatureFlag,
	FeatureFlagDeleteDialogProps,
	FeatureFlagDeleteResponse,
	FeatureFlagDetailResponse,
	FeatureFlagFormDialogProps,
	FeatureFlagMeta,
	FeatureFlagMutationResponse,
	FeatureFlagsContentProps,
	FeatureFlagsListProps,
	FeatureFlagsListResponse,
	FeatureFlagsSummary,
	TargetingRules,
	UpdateFeatureFlagData,
} from "./feature-flags";
export {
	FeatureFlagDeleteDialog,
	FeatureFlagFormDialog,
	FeatureFlagsContent,
	FeatureFlagsList,
	featureFlagQueryKeys,
	useCreateFeatureFlag,
	useDeleteFeatureFlag,
	useFeatureFlag,
	useFeatureFlags,
	useToggleFeatureFlag,
	useUpdateFeatureFlag,
} from "./feature-flags";
export type {
	AppFeedback,
	AppFeedbackStatus,
	AppFeedbackType,
	ExerciseFeedback,
	FeedbackContentProps,
	FeedbackDetailProps,
	FeedbackListProps,
	FeedbackStats,
	FeedbackStatsProps,
	FeedbackStatus,
	FeedbackType,
	Priority,
} from "./feedback";
export { FeedbackContent, FeedbackList, FeedbackStatsCard } from "./feedback";
export type {
	AdminFiltersProps,
	FilterDefinition,
	FilterOption,
	FilterValues,
} from "./filters";
export { AdminFilters } from "./filters";
export type {
	Job,
	JobActionResponse,
	JobCardProps,
	JobsContentProps,
	JobsListResponse,
} from "./jobs";
export {
	JobCard,
	JobsContent,
	RunJobDialog,
	useJobs,
	useStartJob,
	useStopJob,
	useTriggerJob,
} from "./jobs";
export type {
	Module,
	ModuleDetailProps,
	ModulesContentProps,
	ModuleWithStats,
	PipelinePhase,
} from "./modules";
export { ModuleDetailContent, ModuleFormDialog, ModulesContent, ModulesList } from "./modules";
export type { AdminPageHeaderProps, BreadcrumbItem } from "./page-header";
export { AdminPageHeader } from "./page-header";
export type {
	CreatePlanData,
	ListPlansParams,
	Plan,
	PlanCreateDialogProps,
	PlanDeleteResponse,
	PlanDetailResponse,
	PlanEditDialogProps,
	PlanFeatures,
	PlanMutationResponse,
	PlanSubscriber,
	PlanSubscribersResponse,
	PlansContentProps,
	PlansListProps,
	PlansListResponse,
	PlanWithStats,
	UpdatePlanData,
} from "./plans";
export {
	PlanCreateDialog,
	PlanEditDialog,
	PlanFeaturesEditor,
	PlansContent,
	PlansList,
	planKeys,
	useCreatePlan,
	useDeletePlan,
	usePlan,
	usePlanSubscribers,
	usePlans,
	useUpdatePlan,
} from "./plans";
export type {
	BatchSettingsResponse,
	BatchSettingUpdate,
	CreateSettingData,
	Setting,
	SettingCreateDialogProps,
	SettingDetailResponse,
	SettingEditDialogProps,
	SettingMutationResponse,
	SettingsContentProps,
	SettingsListProps,
	SettingsListResponse,
	SettingValueType,
	UpdateSettingData,
} from "./settings";
export {
	SettingEditDialog,
	SettingsContent,
	SettingsList,
	settingQueryKeys,
	useBatchUpdateSettings,
	useCreateSetting,
	useDeleteSetting,
	useOptimisticSettingUpdate,
	useSetting,
	useSettings,
	useUpdateSetting,
} from "./settings";
export type { AdminStatCardProps, TrendDirection } from "./stat-card";
export { AdminStatCard } from "./stat-card";
export type {
	CancelDialogProps,
	CancelSubscriptionData,
	ExtendDialogProps,
	ExtendSubscriptionData,
	PlanCount,
	PlanOption,
	PlansListResponse as SubscriptionPlansListResponse,
	ResumeDialogProps,
	ResumeSubscriptionData,
	StatusCount,
	Subscription,
	SubscriptionActionResponse,
	SubscriptionDetail,
	SubscriptionDetailDialogProps,
	SubscriptionDetailResponse,
	SubscriptionFilters,
	SubscriptionStats,
	SubscriptionStatsCardsProps,
	SubscriptionStatsResponse,
	SubscriptionStatus,
	SubscriptionsContentProps,
	SubscriptionsListProps,
	SubscriptionsListResponse,
} from "./subscriptions";
export {
	CancelDialog,
	ExtendDialog,
	ResumeDialog,
	SubscriptionDetailDialog,
	SubscriptionStatsCards,
	SubscriptionsContent,
	SubscriptionsList,
	subscriptionQueryKeys,
	useCancelSubscription,
	useExtendSubscription,
	usePlans as useSubscriptionPlans,
	useResumeSubscription,
	useSubscription,
	useSubscriptionStats,
	useSubscriptions,
} from "./subscriptions";
export type {
	User,
	UserDetailProps,
	UserRole,
	UserStatus,
	UsersContentProps,
	UserWithStats,
} from "./users";
// Feature modules
export { UserDetailContent, UsersContent, UsersList } from "./users";

/**
 * Validation schemas for API input validation.
 * All schemas use Zod for type-safe validation.
 */

// Export specific items from admin to avoid conflicts with other schemas
export {
	type AnalyticsQuery,
	AnalyticsQuerySchema,
	type BanUser,
	BanUserSchema,
	type CreateExercise,
	CreateExerciseSchema,
	CreateExerciseSchemaBase,
	type CreateFeatureFlag,
	CreateFeatureFlagSchema,
	type CreateModule,
	CreateModuleSchema,
	type CreateSetting,
	CreateSettingSchema,
	DifficultySchema,
	GlossaryTermSchema,
	type ListAppFeedbackQuery,
	ListAppFeedbackQuerySchema,
	type ListBatchJobsQuery,
	ListBatchJobsQuerySchema,
	type ListExerciseFeedbackQuery,
	ListExerciseFeedbackQuerySchema,
	type ListUsersQuery,
	ListUsersQuerySchema,
	type SetSubscription,
	SetSubscriptionSchema,
	SlugSchema,
	TargetingRulesSchema,
	type TriggerBatchJob,
	TriggerBatchJobSchema,
	type UpdateAppFeedback,
	UpdateAppFeedbackSchema,
	type UpdateExercise,
	type UpdateExerciseFeedback,
	UpdateExerciseFeedbackSchema,
	UpdateExerciseSchema,
	type UpdateFeatureFlag,
	UpdateFeatureFlagSchema,
	type UpdateModule,
	UpdateModuleSchema,
	type UpdateSetting,
	UpdateSettingSchema,
	UserRoleSchema,
	UUIDSchema,
} from "./admin";
export * from "./auth";
export * from "./content";
// Export specific items from exercise-content to avoid conflicts
export {
	type CausalAnalysisContent,
	CausalAnalysisContentSchema,
	type ExerciseContent,
	type GuidedAnalysisContent,
	GuidedAnalysisContentSchema,
	getContentSchemaForType,
	type MatchingContent,
	MatchingContentSchema,
	type MultipleChoiceContent,
	MultipleChoiceContentSchema,
	type OpenEndedContent,
	OpenEndedContentSchema,
	type RankingContent,
	RankingContentSchema,
	type ReflectionContent,
	ReflectionContentSchema,
	type ScenarioContent,
	ScenarioContentSchema,
	type TimedDecisionContent,
	TimedDecisionContentSchema,
	validateExerciseContent,
} from "./exercise-content";
export * from "./feedback";
export * from "./streak";
export * from "./user";

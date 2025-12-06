/**
 * AI Templates Types
 *
 * Type definitions for admin AI templates management
 */

import type { User } from "../users";

// ============================================================================
// Constants
// ============================================================================

export const EXERCISE_TYPES = [
	"multiple_choice",
	"open_ended",
	"scenario",
	"ranking",
	"matching",
	"reflection",
	"timed_decision",
	"guided_analysis",
	"causal_analysis",
] as const;

export type ExerciseType = (typeof EXERCISE_TYPES)[number];

export const ANSWER_CLASSIFICATIONS = [
	"brief",
	"detailed",
	"uncertain",
	"human_error",
	"systemic",
	"assumption_based",
] as const;

export type AnswerClassification = (typeof ANSWER_CLASSIFICATIONS)[number];

// ============================================================================
// Entity Types
// ============================================================================

/**
 * Classification rules configuration
 */
export interface ClassificationRules {
	readonly enabledClassifications?: readonly AnswerClassification[];
	readonly confidenceThresholds?: {
		readonly clarificationThreshold?: number;
		readonly rootCauseThreshold?: number;
		readonly probingThreshold?: number;
	};
}

/**
 * Step configuration for AI template
 */
export interface StepConfig {
	readonly minSteps?: number;
	readonly earlyTermination?: {
		readonly rootCauseConfidence?: number;
		readonly allowUserInitiated?: boolean;
		readonly detectCircularReasoning?: boolean;
	};
}

/**
 * AI Template entity
 */
export interface AITemplate {
	readonly id: string;
	readonly name: string;
	readonly description: string | null;
	readonly exerciseType: ExerciseType | null;
	readonly questionSystemPrompt: string | null;
	readonly questionUserPromptTemplate: string | null;
	readonly evaluationSystemPrompt: string | null;
	readonly summarySystemPrompt: string | null;
	readonly model: string;
	readonly temperature: string;
	readonly maxTokensQuestion: number;
	readonly maxTokensEvaluation: number;
	readonly maxSteps: number;
	readonly classificationRules: ClassificationRules | null;
	readonly stepConfig: StepConfig | null;
	readonly isDefault: boolean;
	readonly active: boolean;
	readonly createdAt: string;
	readonly updatedAt: string;
	readonly usageCount: number;
}

// ============================================================================
// API Response Types
// ============================================================================

/**
 * Pagination info in list responses
 */
export interface PaginationInfo {
	readonly page: number;
	readonly limit: number;
	readonly total: number;
	readonly totalPages: number;
}

/**
 * Response for listing templates
 */
export interface AITemplatesListResponse {
	readonly success: boolean;
	readonly templates: readonly AITemplate[];
	readonly pagination: PaginationInfo;
}

/**
 * Response for single template
 */
export interface AITemplateDetailResponse {
	readonly success: boolean;
	readonly template: AITemplate;
}

/**
 * Response for create/update operations
 */
export interface AITemplateMutationResponse {
	readonly success: boolean;
	readonly data: AITemplate;
}

/**
 * Response for delete operation
 */
export interface AITemplateDeleteResponse {
	readonly success: boolean;
	readonly message: string;
	readonly linkedExercisesCleared: number;
}

/**
 * Confirmation request for delete
 */
export interface ConfirmationRequest {
	readonly token: string;
	readonly action: string;
	readonly resourceType: string;
	readonly resourceId: string;
	readonly expiresAt: string;
	readonly impact: {
		readonly affectedRecords: number;
		readonly cascadeDeletes?: readonly { type: string; count: number }[];
		readonly warning?: string;
	};
}

/**
 * Delete confirmation response
 */
export interface AITemplateDeleteConfirmationResponse {
	readonly success: false;
	readonly confirmation: ConfirmationRequest;
}

// ============================================================================
// Filter & Query Types
// ============================================================================

/**
 * Filters for listing templates
 */
export interface AITemplateFilters {
	readonly exerciseType?: ExerciseType;
	readonly includeInactive?: boolean;
}

/**
 * Pagination parameters
 */
export interface PaginationParams {
	readonly page?: number;
	readonly limit?: number;
}

// ============================================================================
// Mutation Types
// ============================================================================

/**
 * Data for creating a new template
 */
export interface CreateAITemplateData {
	readonly name: string;
	readonly description?: string | null;
	readonly exerciseType?: ExerciseType | null;
	readonly questionSystemPrompt?: string | null;
	readonly questionUserPromptTemplate?: string | null;
	readonly evaluationSystemPrompt?: string | null;
	readonly summarySystemPrompt?: string | null;
	readonly model?: string;
	readonly temperature?: number;
	readonly maxTokensQuestion?: number;
	readonly maxTokensEvaluation?: number;
	readonly maxSteps?: number;
	readonly isDefault?: boolean;
	readonly classificationRules?: ClassificationRules | null;
	readonly stepConfig?: StepConfig | null;
}

/**
 * Data for updating a template
 */
export type UpdateAITemplateData = Partial<CreateAITemplateData>;

// ============================================================================
// Component Props Types
// ============================================================================

/**
 * Props for AITemplatesContent component
 */
export interface AITemplatesContentProps {
	readonly user: User;
}

/**
 * Props for AITemplatesList component
 */
export interface AITemplatesListProps {
	readonly onTemplateSelect?: (template: AITemplate) => void;
}

/**
 * Props for AITemplateFormDialog component
 */
export interface AITemplateFormDialogProps {
	readonly template?: AITemplate | null;
	readonly open: boolean;
	readonly onOpenChange: (open: boolean) => void;
	readonly onSuccess?: () => void;
}

/**
 * Props for delete confirmation dialog
 */
export interface AITemplateDeleteDialogProps {
	readonly template: AITemplate | null;
	readonly open: boolean;
	readonly onOpenChange: (open: boolean) => void;
	readonly onSuccess?: () => void;
}

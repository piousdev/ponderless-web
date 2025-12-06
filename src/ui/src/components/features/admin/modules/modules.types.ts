/**
 * Admin Modules Management Types
 *
 * Type definitions for module management components and API responses.
 */

// ============================================================================
// Module Types
// ============================================================================

export type PipelinePhase = "generation" | "analysis" | "execution";

export interface RelatedModule {
	readonly moduleSlug: string;
	readonly boostType: "strong" | "moderate";
	readonly boostAmount: number;
}

export interface Module {
	readonly id: string;
	readonly name: string;
	readonly slug: string;
	readonly description: string;
	readonly shortDescription: string | null;
	readonly icon: string | null;
	readonly color: string | null;
	readonly pipelinePhase: PipelinePhase;
	readonly learningObjectives: readonly string[];
	readonly relatedModules: readonly RelatedModule[];
	readonly estimatedDurationMinutes: number;
	readonly totalExercises: number;
	readonly displayOrder: number;
	readonly active: boolean;
	readonly requiresSubscription: boolean;
	readonly createdAt: string;
	readonly updatedAt: string;
}

export interface ModuleStats {
	readonly exerciseCount: number;
	readonly activeExerciseCount: number;
	readonly totalAttempts: number;
	readonly averageScore: string | null;
}

export interface ModuleWithStats extends Module {
	readonly stats: ModuleStats;
}

// ============================================================================
// Exercise Types (for module detail)
// ============================================================================

export type ExerciseType =
	| "drag_and_drop"
	| "multiple_choice"
	| "short_answer"
	| "matching"
	| "ordering"
	| "text_input"
	| "categorization"
	| "pros_cons"
	| "slider"
	| "freeform"
	| "selection"
	| "matrix_matching";

export type Difficulty = "easy" | "medium" | "hard";

export interface ModuleExercise {
	readonly id: string;
	readonly title: string;
	readonly slug: string;
	readonly exerciseType: ExerciseType;
	readonly level: number;
	readonly difficulty: Difficulty;
	readonly active: boolean;
	readonly completionCount: number;
	readonly averageScore: number | null;
	readonly createdAt: string;
	readonly updatedAt: string;
}

// ============================================================================
// API Response Types
// ============================================================================

export interface ModulesListResponse {
	readonly success: boolean;
	readonly data: readonly Module[];
	readonly pagination: {
		readonly hasMore: boolean;
		readonly total: number;
		readonly page: number;
		readonly totalPages: number;
	};
}

export interface ModuleDetailResponse {
	readonly success: boolean;
	readonly data: ModuleWithStats;
}

export interface ModuleExercisesResponse {
	readonly success: boolean;
	readonly data: readonly ModuleExercise[];
	readonly pagination: {
		readonly hasMore: boolean;
		readonly total: number;
		readonly page: number;
		readonly totalPages: number;
	};
}

export interface BatchModulesResponse {
	readonly success: boolean;
	readonly message: string;
	readonly affectedCount: number;
}

export interface ReorderModulesResponse {
	readonly success: boolean;
	readonly message: string;
}

export interface DeleteModuleResponse {
	readonly success: boolean;
	readonly message: string;
	readonly deactivatedExercises: number;
}

// ============================================================================
// Filter Types
// ============================================================================

export interface ModuleFilters {
	readonly search?: string;
	readonly pipelinePhase?: PipelinePhase;
	readonly active?: boolean;
}

// ============================================================================
// Mutation Types
// ============================================================================

export interface CreateModuleData {
	readonly name: string;
	readonly slug: string;
	readonly description: string;
	readonly shortDescription?: string;
	readonly icon?: string;
	readonly color?: string;
	readonly pipelinePhase: PipelinePhase;
	readonly learningObjectives?: readonly string[];
	readonly relatedModules?: readonly RelatedModule[];
	readonly estimatedDurationMinutes?: number;
	readonly displayOrder?: number;
	readonly requiresSubscription?: boolean;
}

export interface UpdateModuleData {
	readonly name?: string;
	readonly slug?: string;
	readonly description?: string;
	readonly shortDescription?: string;
	readonly icon?: string;
	readonly color?: string;
	readonly pipelinePhase?: PipelinePhase;
	readonly learningObjectives?: readonly string[];
	readonly relatedModules?: readonly RelatedModule[];
	readonly estimatedDurationMinutes?: number;
	readonly displayOrder?: number;
	readonly requiresSubscription?: boolean;
	readonly active?: boolean;
}

export interface ReorderModuleItem {
	readonly id: string;
	readonly displayOrder: number;
}

export interface ReorderModulesData {
	readonly items: readonly ReorderModuleItem[];
}

export type BatchModulesAction = "activate" | "deactivate" | "delete";

export interface BatchModulesData {
	readonly action: BatchModulesAction;
	readonly ids: readonly string[];
}

// ============================================================================
// Component Props Types
// ============================================================================

export interface ModulesContentProps {
	readonly user: {
		readonly id: string;
		readonly email: string;
		readonly name: string | null;
		readonly role: "super_admin" | "admin" | "moderator" | "premium" | "user";
	};
}

export interface ModulesListProps {
	readonly onModuleSelect?: (module: Module) => void;
}

export interface ModuleDetailProps {
	readonly moduleId: string;
}

export interface ModuleFormData {
	readonly name: string;
	readonly slug: string;
	readonly description: string;
	readonly shortDescription: string;
	readonly icon: string;
	readonly color: string;
	readonly pipelinePhase: PipelinePhase;
	readonly learningObjectives: string[];
	readonly estimatedDurationMinutes: number;
	readonly displayOrder: number;
	readonly requiresSubscription: boolean;
}

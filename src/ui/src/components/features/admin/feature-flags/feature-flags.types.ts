/**
 * Feature Flags Types
 *
 * Type definitions for admin feature flags management
 */

import type { User } from "../users";

// ============================================================================
// Entity Types
// ============================================================================

/**
 * Targeting rules for a feature flag
 */
export interface TargetingRules {
	readonly percentage?: number;
	readonly userIds?: readonly string[];
	readonly subscriptionPlans?: readonly string[];
	readonly countries?: readonly string[];
}

/**
 * Metadata about a feature flag
 */
export interface FeatureFlagMeta {
	readonly ageInDays: number;
	readonly isStale: boolean;
	readonly staleWarning: string | null;
}

/**
 * Feature Flag entity
 */
export interface FeatureFlag {
	readonly id: string;
	readonly key: string;
	readonly name: string;
	readonly description: string | null;
	readonly enabled: boolean;
	readonly targetingRules: TargetingRules | null;
	readonly startAt: string | null;
	readonly endAt: string | null;
	readonly createdAt: string;
	readonly updatedAt: string;
	readonly meta?: FeatureFlagMeta;
}

// ============================================================================
// API Response Types
// ============================================================================

/**
 * Summary statistics for feature flags
 */
export interface FeatureFlagsSummary {
	readonly total: number;
	readonly enabled: number;
	readonly disabled: number;
	readonly stale: number;
}

/**
 * Response for listing feature flags
 */
export interface FeatureFlagsListResponse {
	readonly success: boolean;
	readonly data: readonly FeatureFlag[];
	readonly summary: FeatureFlagsSummary;
}

/**
 * Response for single feature flag
 */
export interface FeatureFlagDetailResponse {
	readonly success: boolean;
	readonly data: FeatureFlag;
}

/**
 * Response for create/update operations
 */
export interface FeatureFlagMutationResponse {
	readonly success: boolean;
	readonly data: FeatureFlag;
}

/**
 * Response for delete operation
 */
export interface FeatureFlagDeleteResponse {
	readonly success: boolean;
	readonly message: string;
}

// ============================================================================
// Mutation Types
// ============================================================================

/**
 * Data for creating a new feature flag
 */
export interface CreateFeatureFlagData {
	readonly key: string;
	readonly name: string;
	readonly description?: string | null;
	readonly enabled?: boolean;
	readonly targetingRules?: TargetingRules | null;
	readonly startAt?: string | null;
	readonly endAt?: string | null;
}

/**
 * Data for updating a feature flag
 */
export interface UpdateFeatureFlagData {
	readonly name?: string;
	readonly description?: string | null;
	readonly enabled?: boolean;
	readonly targetingRules?: TargetingRules | null;
	readonly startAt?: string | null;
	readonly endAt?: string | null;
}

// ============================================================================
// Component Props Types
// ============================================================================

/**
 * Props for FeatureFlagsContent component
 */
export interface FeatureFlagsContentProps {
	readonly user: User;
}

/**
 * Props for FeatureFlagsList component
 */
export interface FeatureFlagsListProps {
	readonly onFlagSelect?: (flag: FeatureFlag) => void;
}

/**
 * Props for FeatureFlagFormDialog component
 */
export interface FeatureFlagFormDialogProps {
	readonly flag?: FeatureFlag | null;
	readonly open: boolean;
	readonly onOpenChange: (open: boolean) => void;
	readonly onSuccess?: () => void;
}

/**
 * Props for delete confirmation dialog
 */
export interface FeatureFlagDeleteDialogProps {
	readonly flag: FeatureFlag | null;
	readonly open: boolean;
	readonly onOpenChange: (open: boolean) => void;
	readonly onSuccess?: () => void;
}

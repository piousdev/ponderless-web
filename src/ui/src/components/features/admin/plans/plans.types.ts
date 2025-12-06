/**
 * Plans Types
 *
 * Type definitions for the Plans admin feature
 */

import type { User } from "../users";

// ============================================================================
// Core Types
// ============================================================================

export interface PlanFeatures {
	readonly dailyExerciseLimit: number | null;
	readonly dailyRepetitionLimit: number | null;
	readonly moduleAccess: readonly string[] | "all";
	readonly extendedModeEnabled: boolean;
	readonly aiCoachEnabled: boolean;
	readonly offlineModeEnabled: boolean;
	readonly progressAnalytics: boolean;
	readonly streakProtection: boolean;
	readonly prioritySupport: boolean;
}

export interface Plan {
	readonly id: string;
	readonly name: string;
	readonly slug: string;
	readonly description: string | null;
	readonly priceCents: number;
	readonly currency: string;
	readonly interval: "monthly" | "yearly";
	readonly intervalCount: number;
	readonly trialDays: number;
	readonly features: PlanFeatures;
	readonly creemProductId: string | null;
	readonly creemPriceId: string | null;
	readonly active: boolean;
	readonly displayOrder: number;
	readonly highlighted: boolean;
	readonly createdAt: string;
	readonly updatedAt: string;
	readonly subscriberCount: number;
}

export interface PlanWithStats extends Plan {
	readonly subscriberStats: Record<string, number>;
}

export interface PlanSubscriber {
	readonly subscriptionId: string;
	readonly status: string;
	readonly currentPeriodStart: string;
	readonly currentPeriodEnd: string;
	readonly cancelAtPeriodEnd: boolean;
	readonly createdAt: string;
	readonly userId: string;
	readonly userName: string | null;
	readonly userEmail: string;
	readonly userImage: string | null;
}

// ============================================================================
// API Response Types
// ============================================================================

export interface PaginationInfo {
	readonly page: number;
	readonly limit: number;
	readonly total: number;
	readonly totalPages: number;
}

export interface PlansListResponse {
	readonly success: boolean;
	readonly data: readonly Plan[];
	readonly pagination: PaginationInfo;
}

export interface PlanDetailResponse {
	readonly success: boolean;
	readonly data: PlanWithStats;
}

export interface PlanMutationResponse {
	readonly success: boolean;
	readonly data: Plan;
}

export interface PlanSubscribersResponse {
	readonly success: boolean;
	readonly data: readonly PlanSubscriber[];
	readonly pagination: PaginationInfo;
}

export interface PlanDeleteResponse {
	readonly success: boolean;
	readonly message: string;
}

// ============================================================================
// Mutation Types
// ============================================================================

export interface CreatePlanData {
	readonly name: string;
	readonly slug: string;
	readonly description?: string;
	readonly priceCents: number;
	readonly currency?: string;
	readonly interval: "monthly" | "yearly";
	readonly intervalCount?: number;
	readonly trialDays?: number;
	readonly features: PlanFeatures;
	readonly creemProductId?: string;
	readonly creemPriceId?: string;
	readonly active?: boolean;
	readonly displayOrder?: number;
	readonly highlighted?: boolean;
}

export interface UpdatePlanData {
	readonly name?: string;
	readonly description?: string;
	readonly priceCents?: number;
	readonly currency?: string;
	readonly interval?: "monthly" | "yearly";
	readonly intervalCount?: number;
	readonly trialDays?: number;
	readonly features?: PlanFeatures;
	readonly creemProductId?: string;
	readonly creemPriceId?: string;
	readonly active?: boolean;
	readonly displayOrder?: number;
	readonly highlighted?: boolean;
}

// ============================================================================
// Component Props Types
// ============================================================================

export interface PlansContentProps {
	readonly user: User;
}

export interface PlansListProps {
	readonly onPlanSelect?: (plan: Plan) => void;
}

export interface PlanCreateDialogProps {
	readonly open: boolean;
	readonly onOpenChange: (open: boolean) => void;
	readonly onSuccess?: () => void;
}

export interface PlanEditDialogProps {
	readonly plan: Plan | null;
	readonly open: boolean;
	readonly onOpenChange: (open: boolean) => void;
	readonly onSuccess?: () => void;
}

// ============================================================================
// Query Types
// ============================================================================

export interface ListPlansParams {
	readonly page?: number;
	readonly limit?: number;
	readonly active?: "true" | "false" | "all";
	readonly interval?: "monthly" | "yearly";
}

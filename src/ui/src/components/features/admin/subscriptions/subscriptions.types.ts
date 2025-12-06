/**
 * Subscriptions Types
 *
 * Type definitions for the subscriptions admin feature
 */

import type { User } from "../users";

export type SubscriptionStatus =
	| "trialing"
	| "active"
	| "past_due"
	| "paused"
	| "canceled"
	| "expired";

/**
 * Subscription from list endpoint
 */
export interface Subscription {
	readonly id: string;
	readonly userId: string;
	readonly planId: string;
	readonly status: SubscriptionStatus;
	readonly currentPeriodStart: string;
	readonly currentPeriodEnd: string;
	readonly cancelAtPeriodEnd: boolean;
	readonly canceledAt: string | null;
	readonly cancellationReason: string | null;
	readonly trialStart: string | null;
	readonly trialEnd: string | null;
	readonly createdAt: string;
	readonly userName: string;
	readonly userEmail: string;
	readonly planName: string;
	readonly planPrice: number;
}

/**
 * Detailed subscription from detail endpoint
 */
export interface SubscriptionDetail extends Subscription {
	readonly creemSubscriptionId: string | null;
	readonly creemCustomerId: string | null;
	readonly cancellationFeedback: string | null;
	readonly pausedAt: string | null;
	readonly resumesAt: string | null;
	readonly pastDueAt: string | null;
	readonly gracePeriodEndsAt: string | null;
	readonly updatedAt: string;
	readonly planInterval: string;
}

/**
 * Subscriptions list response
 */
export interface SubscriptionsListResponse {
	readonly success: boolean;
	readonly subscriptions: readonly Subscription[];
	readonly pagination: {
		readonly page: number;
		readonly limit: number;
		readonly total: number;
		readonly totalPages: number;
	};
}

/**
 * Subscription detail response
 */
export interface SubscriptionDetailResponse {
	readonly success: boolean;
	readonly subscription: SubscriptionDetail;
}

/**
 * Status count
 */
export interface StatusCount {
	readonly status: SubscriptionStatus;
	readonly count: number;
}

/**
 * Plan count
 */
export interface PlanCount {
	readonly planId: string;
	readonly planName: string;
	readonly count: number;
}

/**
 * Subscription statistics
 */
export interface SubscriptionStats {
	readonly active: number;
	readonly trialing: number;
	readonly pastDue: number;
	readonly canceledRecent: number;
	readonly expiringSoon: number;
	readonly byStatus: readonly StatusCount[];
	readonly byPlan: readonly PlanCount[];
}

/**
 * Stats response
 */
export interface SubscriptionStatsResponse {
	readonly success: boolean;
	readonly stats: SubscriptionStats;
}

/**
 * Plan for filtering
 */
export interface PlanOption {
	readonly id: string;
	readonly name: string;
}

/**
 * Plans list response
 */
export interface PlansListResponse {
	readonly success: boolean;
	readonly plans: readonly PlanOption[];
}

/**
 * List filters
 */
export interface SubscriptionFilters {
	readonly page?: number;
	readonly limit?: number;
	readonly status?: SubscriptionStatus;
	readonly planId?: string;
	readonly search?: string;
	readonly sortBy?: "createdAt" | "currentPeriodEnd" | "status";
	readonly sortOrder?: "asc" | "desc";
}

/**
 * Action request data
 */
export interface CancelSubscriptionData {
	readonly reason: string;
	readonly immediate: boolean;
}

export interface ExtendSubscriptionData {
	readonly days: number;
	readonly reason: string;
}

export interface ResumeSubscriptionData {
	readonly reason: string;
}

/**
 * Action response
 */
export interface SubscriptionActionResponse {
	readonly success: boolean;
	readonly subscription?: Subscription;
	readonly error?: string;
}

/**
 * Props
 */
export interface SubscriptionsContentProps {
	readonly user: User;
}

export interface SubscriptionsListProps {
	readonly subscriptions: readonly Subscription[];
	readonly isLoading?: boolean;
	readonly onViewDetails?: (subscription: Subscription) => void;
	readonly onCancel?: (subscription: Subscription) => void;
	readonly onExtend?: (subscription: Subscription) => void;
	readonly onResume?: (subscription: Subscription) => void;
}

export interface SubscriptionDetailDialogProps {
	readonly subscription: SubscriptionDetail | null;
	readonly open: boolean;
	readonly onOpenChange: (open: boolean) => void;
	readonly isLoading?: boolean;
}

export interface SubscriptionStatsCardsProps {
	readonly stats: SubscriptionStats | undefined;
	readonly isLoading?: boolean;
}

export interface CancelDialogProps {
	readonly subscription: Subscription | null;
	readonly open: boolean;
	readonly onOpenChange: (open: boolean) => void;
	readonly onConfirm: (data: CancelSubscriptionData) => void;
	readonly isPending?: boolean;
}

export interface ExtendDialogProps {
	readonly subscription: Subscription | null;
	readonly open: boolean;
	readonly onOpenChange: (open: boolean) => void;
	readonly onConfirm: (data: ExtendSubscriptionData) => void;
	readonly isPending?: boolean;
}

export interface ResumeDialogProps {
	readonly subscription: Subscription | null;
	readonly open: boolean;
	readonly onOpenChange: (open: boolean) => void;
	readonly onConfirm: (data: ResumeSubscriptionData) => void;
	readonly isPending?: boolean;
}

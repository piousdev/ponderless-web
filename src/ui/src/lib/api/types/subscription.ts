/**
 * Subscription status enum matching the API
 */
export type SubscriptionStatus =
	| "trialing"
	| "active"
	| "past_due"
	| "paused"
	| "canceled"
	| "expired";

/**
 * Plan features available to subscribers
 */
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

/**
 * Plan details from the subscription
 */
export interface SubscriptionPlan {
	readonly id: string;
	readonly name: string;
	readonly slug: string;
	readonly description: string | null;
	readonly price: number;
	readonly currency: string;
	readonly interval: "month" | "year";
	readonly intervalCount: number;
	readonly features: PlanFeatures;
}

/**
 * Full subscription data from API
 */
export interface Subscription {
	readonly id: string;
	readonly status: SubscriptionStatus;
	readonly isActive: boolean;
	readonly isInGracePeriod: boolean;
	readonly willCancel: boolean;
	readonly currentPeriodStart: string;
	readonly currentPeriodEnd: string;
	readonly trialStart: string | null;
	readonly trialEnd: string | null;
	readonly canceledAt: string | null;
	readonly pausedAt: string | null;
	readonly resumesAt: string | null;
	readonly pastDueAt: string | null;
	readonly gracePeriodEndsAt: string | null;
	readonly createdAt: string;
	readonly plan: SubscriptionPlan;
}

/**
 * Response from GET /api/subscriptions/me
 */
export interface SubscriptionResponse {
	readonly success: true;
	readonly subscription: Subscription | null;
	readonly tier: "free" | "starter" | "pro" | "enterprise";
	readonly message?: string;
}

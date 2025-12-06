/**
 * Analytics Types
 *
 * Type definitions for admin analytics dashboard
 */

import type { User } from "../users";

// ============================================================================
// API Response Types
// ============================================================================

/**
 * Query parameters for analytics endpoints
 */
export interface AnalyticsQueryParams {
	readonly from?: string;
	readonly to?: string;
}

/**
 * Period information in analytics responses
 */
export interface AnalyticsPeriod {
	readonly from: string;
	readonly to: string;
}

/**
 * Metadata for analytics responses
 */
export interface AnalyticsMeta {
	readonly cached: boolean;
	readonly generatedAt: string;
}

// ----------------------------------------------------------------------------
// User Analytics
// ----------------------------------------------------------------------------

export interface UserAnalyticsSummary {
	readonly totalUsers: number;
	readonly newUsers: number;
	readonly activeUsers: number;
	readonly verifiedUsers: number;
	readonly retentionRate7Day: number;
}

export interface UsersByRole {
	readonly role: string;
	readonly count: number;
}

export interface DailySignups {
	readonly date: string;
	readonly count: number;
}

export interface UserAnalyticsBreakdown {
	readonly byRole: readonly UsersByRole[];
	readonly dailySignups: readonly DailySignups[];
}

export interface UserAnalytics {
	readonly period: AnalyticsPeriod;
	readonly summary: UserAnalyticsSummary;
	readonly breakdown: UserAnalyticsBreakdown;
	readonly meta: AnalyticsMeta;
}

// ----------------------------------------------------------------------------
// Exercise Analytics
// ----------------------------------------------------------------------------

export interface ExerciseAnalyticsSummary {
	readonly totalAttempts: number;
	readonly completedAttempts: number;
	readonly completionRate: number;
	readonly averageScore: number;
}

export interface AttemptsByType {
	readonly exerciseType: string;
	readonly attempts: number;
	readonly avgScore: number | null;
}

export interface DailyCompletions {
	readonly date: string;
	readonly attempts: number;
	readonly completed: number;
}

export interface TopExercise {
	readonly exerciseId: string;
	readonly title: string;
	readonly completions: number;
	readonly avgScore: number | null;
}

export interface ExerciseAnalyticsBreakdown {
	readonly byType: readonly AttemptsByType[];
	readonly dailyCompletions: readonly DailyCompletions[];
	readonly topExercises: readonly TopExercise[];
}

export interface ExerciseAnalytics {
	readonly period: AnalyticsPeriod;
	readonly summary: ExerciseAnalyticsSummary;
	readonly breakdown: ExerciseAnalyticsBreakdown;
	readonly meta: AnalyticsMeta;
}

// ----------------------------------------------------------------------------
// Revenue Analytics
// ----------------------------------------------------------------------------

export interface RevenueAnalyticsSummary {
	readonly activeSubscriptions: number;
	readonly newSubscriptions: number;
	readonly canceledSubscriptions: number;
	readonly churnRate: number;
	readonly mrr: number;
	readonly totalRevenue: number;
}

export interface SubscriptionsByStatus {
	readonly status: string;
	readonly count: number;
}

export interface DailyRevenue {
	readonly date: string;
	readonly amount: number;
	readonly count: number;
}

export interface RevenueAnalyticsBreakdown {
	readonly byStatus: readonly SubscriptionsByStatus[];
	readonly dailyRevenue: readonly DailyRevenue[];
}

export interface RevenueAnalytics {
	readonly period: AnalyticsPeriod;
	readonly summary: RevenueAnalyticsSummary;
	readonly breakdown: RevenueAnalyticsBreakdown;
	readonly meta: AnalyticsMeta;
}

// ============================================================================
// Component Props
// ============================================================================

export interface AnalyticsContentProps {
	readonly user: User;
}

export interface AnalyticsDateRangeProps {
	readonly from: Date;
	readonly to: Date;
	readonly onChange: (from: Date, to: Date) => void;
}

export interface UserAnalyticsCardProps {
	readonly data?: UserAnalytics;
	readonly isLoading?: boolean;
	readonly className?: string;
}

export interface ExerciseAnalyticsCardProps {
	readonly data?: ExerciseAnalytics;
	readonly isLoading?: boolean;
	readonly className?: string;
}

export interface RevenueAnalyticsCardProps {
	readonly data?: RevenueAnalytics;
	readonly isLoading?: boolean;
	readonly className?: string;
}

export interface AnalyticsChartProps {
	readonly data: readonly { date: string; value: number }[];
	readonly title: string;
	readonly color?: string;
	readonly isLoading?: boolean;
}

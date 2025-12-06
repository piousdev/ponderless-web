/**
 * Feedback Management Types
 */

import type { User } from "../users";

// ============================================================================
// Common Types
// ============================================================================

export type FeedbackStatus = "pending" | "reviewed" | "addressed" | "dismissed";
export type AppFeedbackStatus = "new" | "in_progress" | "resolved" | "wont_fix";
export type FeedbackType = "exercise" | "app";
export type AppFeedbackType = "bug_report" | "feature_request" | "general";
export type Priority = "low" | "medium" | "high" | "critical";

// ============================================================================
// Exercise Feedback
// ============================================================================

export interface ExerciseFeedback {
	readonly id: string;
	readonly userId: string;
	readonly exerciseId: string;
	readonly referenceId: string;
	readonly rating: number;
	readonly feedbackType: string | null;
	readonly comment: string | null;
	readonly sentimentScore: number | null;
	readonly status: FeedbackStatus;
	readonly platform: string | null;
	readonly reviewedAt: string | null;
	readonly reviewedBy: string | null;
	readonly reviewNotes: string | null;
	readonly adminNotes: string | null;
	readonly createdAt: string;
	readonly updatedAt: string;
	// Joined data
	readonly userEmail?: string | null;
	readonly userName?: string | null;
	readonly exerciseTitle?: string | null;
}

// ============================================================================
// App Feedback
// ============================================================================

export interface AppFeedback {
	readonly id: string;
	readonly userId: string | null;
	readonly referenceId: string;
	readonly type: AppFeedbackType;
	readonly subject: string | null;
	readonly message: string;
	readonly priority: Priority | null;
	readonly status: AppFeedbackStatus;
	readonly platform: string | null;
	readonly page: string | null;
	readonly sentimentScore: number | null;
	readonly email: string | null;
	readonly resolvedAt: string | null;
	readonly resolvedBy: string | null;
	readonly resolutionNotes: string | null;
	readonly adminNotes: string | null;
	readonly createdAt: string;
	readonly updatedAt: string;
	// Joined data
	readonly userEmail?: string | null;
	readonly userName?: string | null;
}

// ============================================================================
// Feedback Stats
// ============================================================================

export interface FeedbackStats {
	readonly summary: {
		readonly totalFeedback: number;
		readonly exerciseFeedback: number;
		readonly appFeedback: number;
		readonly pendingReview: number;
	};
	readonly exercise: {
		readonly total: number;
		readonly byStatus: Readonly<Record<string, number>>;
		readonly byRating: Readonly<Record<string, number>>;
		readonly timeSeries: readonly {
			readonly date: string;
			readonly count: number;
		}[];
	};
	readonly app: {
		readonly total: number;
		readonly byStatus: Readonly<Record<string, number>>;
		readonly byType: Readonly<Record<string, number>>;
		readonly byPriority: Readonly<Record<string, number>>;
		readonly timeSeries: readonly {
			readonly date: string;
			readonly count: number;
		}[];
	};
}

// ============================================================================
// API Request/Response Types
// ============================================================================

export interface ListExerciseFeedbackParams {
	readonly status?: FeedbackStatus;
	readonly rating?: number;
	readonly exerciseId?: string;
	readonly userId?: string;
	readonly sortBy?: "createdAt" | "rating";
	readonly sortOrder?: "asc" | "desc";
	readonly page?: number;
	readonly limit?: number;
}

export interface ListAppFeedbackParams {
	readonly status?: AppFeedbackStatus;
	readonly type?: AppFeedbackType;
	readonly priority?: Priority;
	readonly sortBy?: "createdAt" | "priority";
	readonly sortOrder?: "asc" | "desc";
	readonly page?: number;
	readonly limit?: number;
}

export interface FeedbackStatsParams {
	readonly from?: string;
	readonly to?: string;
	readonly groupBy?: "day" | "week" | "month";
}

export interface UpdateExerciseFeedbackRequest {
	readonly status: FeedbackStatus;
	readonly reviewNotes?: string;
	readonly adminNotes?: string;
}

export interface UpdateAppFeedbackRequest {
	readonly status: AppFeedbackStatus;
	readonly priority?: Priority;
	readonly adminNotes?: string;
	readonly resolutionNotes?: string;
}

export interface RespondToFeedbackRequest {
	readonly response: string;
	readonly sendEmail?: boolean;
}

export interface BatchFeedbackRequest {
	readonly feedbackType: FeedbackType;
	readonly ids: readonly string[];
	readonly action: "resolve" | "dismiss" | "mark_reviewed" | "delete";
}

export interface BatchFeedbackResponse {
	readonly requestedCount: number;
	readonly updatedCount: number;
}

export interface PaginatedResponse<T> {
	readonly data: readonly T[];
	readonly pagination: {
		readonly total: number;
		readonly page: number;
		readonly limit: number;
		readonly totalPages: number;
	};
}

// ============================================================================
// Component Props
// ============================================================================

export interface FeedbackContentProps {
	readonly user: User;
}

export interface FeedbackStatsProps {
	readonly className?: string;
}

export interface FeedbackListProps {
	readonly type: FeedbackType;
	readonly className?: string;
}

export interface FeedbackDetailProps {
	readonly feedback: ExerciseFeedback | AppFeedback;
	readonly type: FeedbackType;
	readonly onClose: () => void;
	readonly onStatusChange: () => void;
}

import { pgEnum } from "drizzle-orm/pg-core";

/**
 * User roles for role-based access control.
 * - super_admin: Full system access, can manage other admins
 * - admin: Administrative access (legacy, prefer super_admin)
 * - moderator: Content management and feedback triage
 * - premium: Premium subscriber
 * - user: Regular user
 */
export const userRoleEnum = pgEnum("user_role", [
	"super_admin",
	"admin",
	"moderator",
	"premium",
	"user",
]);

/**
 * Admin permissions for granular access control.
 * Format: resource:action
 */
export const adminPermissionEnum = pgEnum("admin_permission", [
	"users:read",
	"users:write",
	"users:delete",
	"content:read",
	"content:write",
	"content:delete",
	"feedback:read",
	"feedback:write",
	"analytics:read",
	"system:read",
	"system:write",
	"audit:read",
]);

export const subscriptionStatusEnum = pgEnum("subscription_status", [
	"trialing",
	"active",
	"past_due",
	"paused",
	"canceled",
	"expired",
]);

export const exerciseTypeEnum = pgEnum("exercise_type", [
	"multiple_choice",
	"open_ended",
	"scenario",
	"ranking",
	"matching",
	"reflection",
	"timed_decision",
	"guided_analysis",
	"causal_analysis",
]);

export const difficultyEnum = pgEnum("difficulty", ["easy", "medium", "hard"]);

export const completionStatusEnum = pgEnum("completion_status", [
	"in_progress",
	"completed",
	"skipped",
	"abandoned",
]);

export const assignmentTypeEnum = pgEnum("assignment_type", [
	"daily_featured",
	"practice",
	"bonus",
	"makeup",
	"recommended",
	"integration",
]);

export const interventionTypeEnum = pgEnum("intervention_type", [
	"low_performance",
	"plateau",
	"rapid_decline",
	"streak_risk",
	"erratic_performance",
	"long_absence",
]);

export const interventionStatusEnum = pgEnum("intervention_status", [
	"pending",
	"active",
	"resolved",
	"dismissed",
]);

export const webhookProcessingStatusEnum = pgEnum("webhook_processing_status", [
	"pending",
	"processed",
	"failed",
	"retrying",
]);

/**
 * FSRS card states following the Free Spaced Repetition Scheduler model.
 * - new: Card has never been reviewed
 * - learning: Card is in initial learning phase
 * - review: Card has graduated to review phase
 * - relearning: Card was forgotten and is being relearned
 */
export const fsrsStateEnum = pgEnum("fsrs_state", ["new", "learning", "review", "relearning"]);

/**
 * Exercise session status tracking.
 * - in_progress: Session started, not all exercises completed
 * - reviewing: All exercises completed, user is viewing review
 * - completed: Session fully finished (review viewed)
 * - abandoned: User left session without completing
 */
export const sessionStatusEnum = pgEnum("session_status", [
	"in_progress",
	"reviewing",
	"completed",
	"abandoned",
]);

/**
 * Entry point for exercise sessions.
 * Tracks how user started the session for navigation and analytics.
 */
export const sessionEntryPointEnum = pgEnum("session_entry_point", [
	"daily_assignment",
	"module_practice",
	"recommended",
	"continue_learning",
	"analysis",
]);

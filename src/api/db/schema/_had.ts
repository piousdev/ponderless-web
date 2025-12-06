/**
 * Ponderless Database Schema - Complete Production Version
 *
 * PostgreSQL via Neon + Drizzle ORM
 *
 * Domain Groups:
 * 1. Authentication (Better Auth)
 * 2. User Profiles & Preferences
 * 3. Billing & Subscriptions
 * 4. Content (Modules, Exercises)
 * 5. Progress & Completions
 * 6. Adaptive Learning System
 * 7. Streaks & Daily Limits
 * 8. Achievements & Gamification
 * 9. Assessments (Standardized Tests)
 * 10. Notifications & Push
 * 11. Feedback
 * 12. GDPR & Compliance
 * 13. System & Configuration
 */

import { relations } from "drizzle-orm";
import {
	boolean,
	date,
	decimal,
	index,
	integer,
	jsonb,
	pgEnum,
	pgTable,
	smallint,
	text,
	time,
	timestamp,
	uniqueIndex,
	uuid,
	varchar,
} from "drizzle-orm/pg-core";

/* =============================================================================
   ENUMS
   ============================================================================= */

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

/* =============================================================================
   1. AUTHENTICATION (Better Auth)
   ============================================================================= */

export const users = pgTable(
	"users",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		email: varchar("email", { length: 255 }).notNull().unique(),
		emailVerified: boolean("email_verified").default(false).notNull(),
		name: varchar("name", { length: 255 }),
		image: text("image"),
		createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
		updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(t) => [index("users_email_idx").on(t.email), index("users_created_at_idx").on(t.createdAt)]
);

export const sessions = pgTable(
	"sessions",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		userId: uuid("user_id")
			.notNull()
			.references(() => users.id, { onDelete: "cascade" }),
		token: text("token").notNull().unique(),
		expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
		ipAddress: varchar("ip_address", { length: 45 }),
		userAgent: text("user_agent"),
		createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
		updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(t) => [
		index("sessions_user_id_idx").on(t.userId),
		index("sessions_token_idx").on(t.token),
		index("sessions_expires_at_idx").on(t.expiresAt),
	]
);

export const accounts = pgTable(
	"accounts",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		userId: uuid("user_id")
			.notNull()
			.references(() => users.id, { onDelete: "cascade" }),
		accountId: text("account_id").notNull(),
		providerId: varchar("provider_id", { length: 50 }).notNull(),
		accessToken: text("access_token"),
		refreshToken: text("refresh_token"),
		accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
		refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
		scope: text("scope"),
		idToken: text("id_token"),
		password: text("password"),
		createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
		updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(t) => [
		index("accounts_user_id_idx").on(t.userId),
		uniqueIndex("accounts_provider_account_idx").on(t.providerId, t.accountId),
	]
);

export const verifications = pgTable(
	"verifications",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		identifier: text("identifier").notNull(),
		value: text("value").notNull(),
		expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
		createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
		updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(t) => [index("verifications_identifier_idx").on(t.identifier)]
);

/* =============================================================================
   2. USER PROFILES & PREFERENCES
   ============================================================================= */

export const userProfiles = pgTable(
	"user_profiles",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		userId: uuid("user_id")
			.notNull()
			.references(() => users.id, { onDelete: "cascade" })
			.unique(),

		// Locale & timezone
		timezone: varchar("timezone", { length: 50 }).default("Europe/Brussels").notNull(),
		locale: varchar("locale", { length: 10 }).default("en").notNull(),
		country: varchar("country", { length: 2 }), // ISO 3166-1 alpha-2

		// Onboarding
		onboardingCompletedAt: timestamp("onboarding_completed_at", { withTimezone: true }),
		onboardingStep: smallint("onboarding_step").default(0).notNull(),
		onboardingData: jsonb("onboarding_data").$type<{
			goals?: string[];
			experienceLevel?: string;
			learningStyle?: string;
			availableTime?: number;
		}>(),

		// Notification preferences
		dailyReminderEnabled: boolean("daily_reminder_enabled").default(true).notNull(),
		dailyReminderTime: time("daily_reminder_time").default("09:00").notNull(),
		weekendRemindersEnabled: boolean("weekend_reminders_enabled").default(true).notNull(),
		emailNotificationsEnabled: boolean("email_notifications_enabled").default(true).notNull(),
		pushNotificationsEnabled: boolean("push_notifications_enabled").default(true).notNull(),

		// Learning preferences
		preferredDifficulty: varchar("preferred_difficulty", { length: 20 })
			.default("adaptive")
			.notNull(),
		dailyGoalMinutes: smallint("daily_goal_minutes").default(2).notNull(),
		focusModules: jsonb("focus_modules").$type<string[]>().default([]),

		// Acquisition tracking
		referralSource: varchar("referral_source", { length: 100 }),
		referralCode: varchar("referral_code", { length: 50 }),
		utmSource: varchar("utm_source", { length: 100 }),
		utmMedium: varchar("utm_medium", { length: 100 }),
		utmCampaign: varchar("utm_campaign", { length: 100 }),
		utmContent: varchar("utm_content", { length: 100 }),
		utmTerm: varchar("utm_term", { length: 100 }),

		createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
		updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(t) => [index("user_profiles_user_id_idx").on(t.userId)]
);

/* =============================================================================
   3. BILLING & SUBSCRIPTIONS (Creem)
   ============================================================================= */

export const plans = pgTable(
	"plans",
	{
		id: uuid("id").primaryKey().defaultRandom(),

		// Identity
		name: varchar("name", { length: 100 }).notNull(),
		slug: varchar("slug", { length: 50 }).notNull().unique(),
		description: text("description"),

		// Pricing (stored in cents)
		priceCents: integer("price_cents").notNull(),
		currency: varchar("currency", { length: 3 }).default("EUR").notNull(),
		interval: varchar("interval", { length: 20 }).notNull(), // monthly, yearly
		intervalCount: smallint("interval_count").default(1).notNull(),

		// Trial
		trialDays: smallint("trial_days").default(0).notNull(),

		// Features & limits
		features: jsonb("features")
			.$type<{
				dailyExerciseLimit: number | null; // null = unlimited
				dailyRepetitionLimit: number | null;
				moduleAccess: string[] | "all";
				extendedModeEnabled: boolean;
				aiCoachEnabled: boolean;
				offlineModeEnabled: boolean;
				progressAnalytics: boolean;
				streakProtection: boolean;
				prioritySupport: boolean;
			}>()
			.notNull(),

		// Creem integration
		creemProductId: varchar("creem_product_id", { length: 100 }),
		creemPriceId: varchar("creem_price_id", { length: 100 }),

		// Display
		active: boolean("active").default(true).notNull(),
		displayOrder: smallint("display_order").default(0).notNull(),
		highlighted: boolean("highlighted").default(false).notNull(),

		createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
		updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(t) => [index("plans_slug_idx").on(t.slug), index("plans_active_idx").on(t.active)]
);

export const subscriptions = pgTable(
	"subscriptions",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		userId: uuid("user_id")
			.notNull()
			.references(() => users.id, { onDelete: "cascade" }),
		planId: uuid("plan_id")
			.notNull()
			.references(() => plans.id),

		// Status
		status: subscriptionStatusEnum("status").notNull(),

		// Creem
		creemSubscriptionId: varchar("creem_subscription_id", { length: 100 }).unique(),
		creemCustomerId: varchar("creem_customer_id", { length: 100 }),

		// Current billing period
		currentPeriodStart: timestamp("current_period_start", { withTimezone: true }).notNull(),
		currentPeriodEnd: timestamp("current_period_end", { withTimezone: true }).notNull(),

		// Trial
		trialStart: timestamp("trial_start", { withTimezone: true }),
		trialEnd: timestamp("trial_end", { withTimezone: true }),

		// Cancellation
		cancelAtPeriodEnd: boolean("cancel_at_period_end").default(false).notNull(),
		canceledAt: timestamp("canceled_at", { withTimezone: true }),
		cancellationReason: text("cancellation_reason"),
		cancellationFeedback: text("cancellation_feedback"),

		// Pause (premium feature)
		pausedAt: timestamp("paused_at", { withTimezone: true }),
		resumesAt: timestamp("resumes_at", { withTimezone: true }),

		createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
		updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(t) => [
		index("subscriptions_user_id_idx").on(t.userId),
		index("subscriptions_status_idx").on(t.status),
		index("subscriptions_creem_subscription_id_idx").on(t.creemSubscriptionId),
		index("subscriptions_current_period_end_idx").on(t.currentPeriodEnd),
	]
);

export const paymentEvents = pgTable(
	"payment_events",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
		subscriptionId: uuid("subscription_id").references(() => subscriptions.id, {
			onDelete: "set null",
		}),

		// Creem webhook event
		creemEventId: varchar("creem_event_id", { length: 100 }).notNull().unique(),
		eventType: varchar("event_type", { length: 100 }).notNull(),

		// Raw payload (for debugging/reprocessing)
		payload: jsonb("payload").notNull(),

		// Processing status
		processedAt: timestamp("processed_at", { withTimezone: true }),
		processingError: text("processing_error"),
		retryCount: smallint("retry_count").default(0).notNull(),

		createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(t) => [
		index("payment_events_user_id_idx").on(t.userId),
		index("payment_events_event_type_idx").on(t.eventType),
		index("payment_events_creem_event_id_idx").on(t.creemEventId),
		index("payment_events_created_at_idx").on(t.createdAt),
	]
);

export const invoices = pgTable(
	"invoices",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		userId: uuid("user_id")
			.notNull()
			.references(() => users.id, { onDelete: "cascade" }),
		subscriptionId: uuid("subscription_id").references(() => subscriptions.id, {
			onDelete: "set null",
		}),

		// Creem
		creemInvoiceId: varchar("creem_invoice_id", { length: 100 }).unique(),

		// Invoice details
		invoiceNumber: varchar("invoice_number", { length: 50 }),
		status: varchar("status", { length: 30 }).notNull(), // draft, open, paid, void, uncollectible

		// Amounts (in cents)
		subtotalCents: integer("subtotal_cents").notNull(),
		taxCents: integer("tax_cents").default(0).notNull(),
		totalCents: integer("total_cents").notNull(),
		currency: varchar("currency", { length: 3 }).default("EUR").notNull(),

		// VAT (EU compliance)
		vatRate: decimal("vat_rate", { precision: 5, scale: 2 }),
		vatNumber: varchar("vat_number", { length: 50 }),
		vatCountry: varchar("vat_country", { length: 2 }),

		// Dates
		invoiceDate: date("invoice_date").notNull(),
		dueDate: date("due_date"),
		paidAt: timestamp("paid_at", { withTimezone: true }),

		// PDF
		invoiceUrl: text("invoice_url"),

		createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
		updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(t) => [
		index("invoices_user_id_idx").on(t.userId),
		index("invoices_status_idx").on(t.status),
		index("invoices_invoice_date_idx").on(t.invoiceDate),
	]
);

/* =============================================================================
   4. CONTENT (Modules & Exercises)
   ============================================================================= */

export const modules = pgTable(
	"modules",
	{
		id: uuid("id").primaryKey().defaultRandom(),

		// Identity
		name: varchar("name", { length: 100 }).notNull(),
		slug: varchar("slug", { length: 50 }).notNull().unique(),
		description: text("description").notNull(),
		shortDescription: varchar("short_description", { length: 255 }),

		// Visual
		icon: varchar("icon", { length: 50 }),
		color: varchar("color", { length: 7 }),

		// Categorization (from taxonomy)
		pipelinePhase: varchar("pipeline_phase", { length: 30 }).notNull(), // generation, analysis, execution

		// Learning objectives
		learningObjectives: jsonb("learning_objectives").$type<string[]>().default([]),

		// Stats (for cross-module effects)
		relatedModules: jsonb("related_modules")
			.$type<
				{
					moduleSlug: string;
					boostType: "strong" | "moderate";
					boostAmount: number;
				}[]
			>()
			.default([]),

		// Metrics
		estimatedDurationMinutes: smallint("estimated_duration_minutes").default(2).notNull(),
		totalExercises: integer("total_exercises").default(0).notNull(),

		// Display
		displayOrder: smallint("display_order").default(0).notNull(),
		active: boolean("active").default(true).notNull(),
		requiresSubscription: boolean("requires_subscription").default(false).notNull(),

		createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
		updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(t) => [
		index("modules_slug_idx").on(t.slug),
		index("modules_active_idx").on(t.active),
		index("modules_pipeline_phase_idx").on(t.pipelinePhase),
	]
);

export const exercises = pgTable(
	"exercises",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		moduleId: uuid("module_id")
			.notNull()
			.references(() => modules.id, { onDelete: "cascade" }),

		// Identity
		title: varchar("title", { length: 255 }).notNull(),
		slug: varchar("slug", { length: 100 }).notNull(),
		description: text("description"),

		// Instructions
		instructions: text("instructions").notNull(),
		instructionsShort: varchar("instructions_short", { length: 500 }),

		// Exercise type and content
		exerciseType: exerciseTypeEnum("exercise_type").notNull(),
		content: jsonb("content")
			.$type<{
				// Multiple choice
				question?: string;
				options?: Array<{ id: string; text: string; isCorrect?: boolean; partialCredit?: number }>;

				// Scenarios
				scenario?: string;
				context?: string;

				// Open-ended
				prompt?: string;
				minWords?: number;
				maxWords?: number;

				// Ranking
				items?: Array<{ id: string; text: string; correctOrder?: number }>;

				// Matching
				pairs?: Array<{ left: string; right: string }>;

				// Timed decision (Execution Under Uncertainty)
				timeLimitSeconds?: number;

				// Common
				hints?: string[];
				explanation?: string;
				resources?: Array<{ title: string; url: string }>;
			}>()
			.notNull(),

		// Difficulty & leveling (1-10 levels, 1-100 difficulty score)
		level: smallint("level").default(1).notNull(), // 1-10
		difficultyScore: smallint("difficulty_score").default(50).notNull(), // 1-100 for fine-grained adaptation
		difficulty: difficultyEnum("difficulty").default("medium").notNull(),

		// Timing
		estimatedDurationSeconds: smallint("estimated_duration_seconds").default(120).notNull(),

		// Scoring
		points: smallint("points").default(10).notNull(),
		scoringType: varchar("scoring_type", { length: 30 }).default("binary").notNull(),
		scoringRubric: jsonb("scoring_rubric").$type<{
			criteria?: Array<{
				name: string;
				weight: number;
				levels: Array<{ score: number; description: string }>;
			}>;
			maxScore?: number;
		}>(),

		// AI evaluation
		aiEvaluationEnabled: boolean("ai_evaluation_enabled").default(false).notNull(),
		aiEvaluationPrompt: text("ai_evaluation_prompt"),

		// Tags for filtering
		tags: jsonb("tags").$type<string[]>().default([]),
		biasTypes: jsonb("bias_types").$type<string[]>().default([]), // For Bias Recognition module

		// Extended mode (Premium)
		hasExtendedMode: boolean("has_extended_mode").default(false).notNull(),
		extendedContent: jsonb("extended_content").$type<{
			additionalPrompts?: string[];
			deeperAnalysis?: string;
			extraChallenges?: string[];
		}>(),

		// Integration exercise flag
		isIntegrationExercise: boolean("is_integration_exercise").default(false).notNull(),
		requiredModules: jsonb("required_modules").$type<string[]>().default([]),

		// Status
		active: boolean("active").default(true).notNull(),
		publishedAt: timestamp("published_at", { withTimezone: true }),

		// Denormalized stats (updated by batch job)
		completionCount: integer("completion_count").default(0).notNull(),
		averageScore: decimal("average_score", { precision: 5, scale: 2 }),
		averageDurationSeconds: integer("average_duration_seconds"),

		createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
		updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(t) => [
		index("exercises_module_id_idx").on(t.moduleId),
		index("exercises_level_idx").on(t.level),
		index("exercises_difficulty_score_idx").on(t.difficultyScore),
		index("exercises_active_idx").on(t.active),
		index("exercises_exercise_type_idx").on(t.exerciseType),
		index("exercises_is_integration_idx").on(t.isIntegrationExercise),
		uniqueIndex("exercises_module_slug_idx").on(t.moduleId, t.slug),
	]
);

/* =============================================================================
   5. PROGRESS & COMPLETIONS
   ============================================================================= */

// Full detail storage of every attempt (never delete - needed for ML)
export const exerciseAttempts = pgTable(
	"exercise_attempts",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		userId: uuid("user_id")
			.notNull()
			.references(() => users.id, { onDelete: "cascade" }),
		exerciseId: uuid("exercise_id")
			.notNull()
			.references(() => exercises.id, { onDelete: "cascade" }),
		moduleId: uuid("module_id")
			.notNull()
			.references(() => modules.id, { onDelete: "cascade" }),
		dailyAssignmentId: uuid("daily_assignment_id").references(() => dailyAssignments.id, {
			onDelete: "set null",
		}),

		// Session context
		sessionId: uuid("session_id"), // Links attempts in same session
		attemptNumber: smallint("attempt_number").default(1).notNull(), // 1st, 2nd, 3rd try today

		// Level/difficulty at time of attempt
		exerciseLevel: smallint("exercise_level").notNull(),
		exerciseDifficultyScore: smallint("exercise_difficulty_score").notNull(),

		// Timing
		startedAt: timestamp("started_at", { withTimezone: true }).notNull(),
		completedAt: timestamp("completed_at", { withTimezone: true }),
		durationSeconds: integer("duration_seconds"),

		// Response (full detail for ML)
		response: jsonb("response").$type<{
			// Multiple choice
			selectedOptionId?: string;
			selectedOptionIds?: string[];

			// Open-ended
			text?: string;

			// Ranking
			orderedItemIds?: string[];

			// Matching
			matches?: Array<{ leftId: string; rightId: string }>;

			// Timed decision
			decisionMadeAt?: number; // ms from start

			// Meta
			skipped?: boolean;
			hintsUsed?: number;
			usedExtendedMode?: boolean;
		}>(),

		// Scoring (0-100 scale)
		score: smallint("score"), // 0-100 percentage
		pointsEarned: smallint("points_earned"),
		maxPoints: smallint("max_points"),

		// AI feedback (for open-ended)
		aiFeedback: jsonb("ai_feedback").$type<{
			overallScore?: number;
			strengths?: string[];
			improvements?: string[];
			detailedFeedback?: string;
			rubricScores?: Array<{ criterion: string; score: number; feedback: string }>;
		}>(),

		// Status
		status: completionStatusEnum("status").default("in_progress").notNull(),

		// Device context (for analytics)
		deviceType: varchar("device_type", { length: 20 }), // mobile, desktop, tablet
		platform: varchar("platform", { length: 20 }), // ios, android, web

		createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(t) => [
		index("exercise_attempts_user_id_idx").on(t.userId),
		index("exercise_attempts_exercise_id_idx").on(t.exerciseId),
		index("exercise_attempts_module_id_idx").on(t.moduleId),
		index("exercise_attempts_user_exercise_idx").on(t.userId, t.exerciseId),
		index("exercise_attempts_completed_at_idx").on(t.completedAt),
		index("exercise_attempts_status_idx").on(t.status),
		index("exercise_attempts_created_at_idx").on(t.createdAt),
	]
);

// Daily assignments (featured exercise + practice recommendations)
export const dailyAssignments = pgTable(
	"daily_assignments",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		userId: uuid("user_id")
			.notNull()
			.references(() => users.id, { onDelete: "cascade" }),
		exerciseId: uuid("exercise_id")
			.notNull()
			.references(() => exercises.id, { onDelete: "cascade" }),
		moduleId: uuid("module_id")
			.notNull()
			.references(() => modules.id, { onDelete: "cascade" }),

		// Assignment details
		assignedDate: date("assigned_date").notNull(),
		assignmentType: assignmentTypeEnum("assignment_type").default("daily_featured").notNull(),

		// Status
		status: varchar("status", { length: 20 }).default("pending").notNull(), // pending, completed, skipped, expired
		completedAt: timestamp("completed_at", { withTimezone: true }),

		// Best score (highest score from all attempts)
		bestScore: smallint("best_score"),
		totalAttempts: smallint("total_attempts").default(0).notNull(),

		// Expiry
		expiresAt: timestamp("expires_at", { withTimezone: true }),

		// For makeup/catchup assignments
		originalDate: date("original_date"),

		// Notification tracking
		reminderSentAt: timestamp("reminder_sent_at", { withTimezone: true }),

		createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(t) => [
		index("daily_assignments_user_id_idx").on(t.userId),
		index("daily_assignments_assigned_date_idx").on(t.assignedDate),
		index("daily_assignments_user_date_idx").on(t.userId, t.assignedDate),
		index("daily_assignments_status_idx").on(t.status),
		uniqueIndex("daily_assignments_user_date_type_idx").on(
			t.userId,
			t.assignedDate,
			t.assignmentType
		),
	]
);

// User progress per module (level progression)
export const moduleProgress = pgTable(
	"module_progress",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		userId: uuid("user_id")
			.notNull()
			.references(() => users.id, { onDelete: "cascade" }),
		moduleId: uuid("module_id")
			.notNull()
			.references(() => modules.id, { onDelete: "cascade" }),

		// Current level (1-10)
		currentLevel: smallint("current_level").default(1).notNull(),
		levelProgress: smallint("level_progress").default(0).notNull(), // 0-100% to next level

		// Exercise counts
		exercisesCompleted: integer("exercises_completed").default(0).notNull(),
		exercisesAvailable: integer("exercises_available").default(0).notNull(),

		// Scoring
		totalScore: integer("total_score").default(0).notNull(),
		maxPossibleScore: integer("max_possible_score").default(0).notNull(),
		averageScorePercentage: decimal("average_score_percentage", { precision: 5, scale: 2 }),

		// Time spent
		totalDurationSeconds: integer("total_duration_seconds").default(0).notNull(),

		// Status
		status: varchar("status", { length: 20 }).default("not_started").notNull(),
		startedAt: timestamp("started_at", { withTimezone: true }),
		lastActivityAt: timestamp("last_activity_at", { withTimezone: true }),

		// Milestones (levels 3, 6, 9, 10)
		milestonesReached: jsonb("milestones_reached")
			.$type<{
				level3?: { reachedAt: string };
				level6?: { reachedAt: string };
				level9?: { reachedAt: string };
				level10?: { reachedAt: string };
			}>()
			.default({}),

		createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
		updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(t) => [
		index("module_progress_user_id_idx").on(t.userId),
		index("module_progress_module_id_idx").on(t.moduleId),
		uniqueIndex("module_progress_user_module_idx").on(t.userId, t.moduleId),
	]
);

/* =============================================================================
   6. ADAPTIVE LEARNING SYSTEM
   ============================================================================= */

// Rolling performance summaries (computed daily at 3 AM)
export const performanceSummaries = pgTable(
	"performance_summaries",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		userId: uuid("user_id")
			.notNull()
			.references(() => users.id, { onDelete: "cascade" }),
		moduleId: uuid("module_id")
			.notNull()
			.references(() => modules.id, { onDelete: "cascade" }),

		// Time window
		summaryDate: date("summary_date").notNull(),
		timeWindow: varchar("time_window", { length: 20 }).notNull(), // last_7_days, last_30_days, all_time

		// Performance metrics
		totalExercises: integer("total_exercises").default(0).notNull(),
		avgScore: decimal("avg_score", { precision: 5, scale: 2 }),
		medianScore: decimal("median_score", { precision: 5, scale: 2 }),
		scoreStdDeviation: decimal("score_std_deviation", { precision: 5, scale: 2 }),

		// Timing
		avgTimeSeconds: integer("avg_time_seconds"),

		// Trend (calculated via linear regression)
		scoreTrend: varchar("score_trend", { length: 20 }), // improving, stable, declining
		trendSlope: decimal("trend_slope", { precision: 6, scale: 4 }),
		trendConfidence: decimal("trend_confidence", { precision: 4, scale: 3 }), // R² value

		// Question type analysis
		strongQuestionTypes: jsonb("strong_question_types").$type<string[]>().default([]),
		weakQuestionTypes: jsonb("weak_question_types").$type<string[]>().default([]),

		// Bias-specific (for Bias Recognition module)
		strongBiasTypes: jsonb("strong_bias_types").$type<string[]>().default([]),
		weakBiasTypes: jsonb("weak_bias_types").$type<string[]>().default([]),

		computedAt: timestamp("computed_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(t) => [
		index("performance_summaries_user_id_idx").on(t.userId),
		index("performance_summaries_module_id_idx").on(t.moduleId),
		index("performance_summaries_summary_date_idx").on(t.summaryDate),
		uniqueIndex("performance_summaries_unique_idx").on(
			t.userId,
			t.moduleId,
			t.summaryDate,
			t.timeWindow
		),
	]
);

// User adaptive profile (recency-weighted, updated daily)
export const adaptiveProfiles = pgTable(
	"adaptive_profiles",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		userId: uuid("user_id")
			.notNull()
			.references(() => users.id, { onDelete: "cascade" }),
		moduleId: uuid("module_id")
			.notNull()
			.references(() => modules.id, { onDelete: "cascade" }),

		// Weighted score (recent performance weighted more heavily)
		weightedScore: decimal("weighted_score", { precision: 5, scale: 2 }),

		// Performance velocity (rate of improvement)
		performanceVelocity: decimal("performance_velocity", { precision: 6, scale: 4 }),

		// Consistency (low variance = high consistency)
		consistencyScore: decimal("consistency_score", { precision: 5, scale: 2 }),

		// Difficulty preference (detected, not user-selected)
		detectedDifficultyPreference: smallint("detected_difficulty_preference"), // 1-100

		// Recommended difficulty for next exercise
		recommendedDifficulty: smallint("recommended_difficulty"), // 1-100

		// Status flags
		needsSupport: boolean("needs_support").default(false).notNull(),
		isExcelling: boolean("is_excelling").default(false).notNull(),
		isPlateaued: boolean("is_plateaued").default(false).notNull(),

		// Cross-module boost (from related modules)
		crossModuleBoost: smallint("cross_module_boost").default(0).notNull(),

		// What triggered last adaptation
		lastAdaptationTriggers: jsonb("last_adaptation_triggers")
			.$type<
				{
					trigger: string;
					value: number;
					action: string;
					timestamp: string;
				}[]
			>()
			.default([]),

		// Minimum data flags
		hasMinimumData: boolean("has_minimum_data").default(false).notNull(),
		exerciseCount: integer("exercise_count").default(0).notNull(),

		lastComputedAt: timestamp("last_computed_at", { withTimezone: true }),
		createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
		updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(t) => [
		index("adaptive_profiles_user_id_idx").on(t.userId),
		index("adaptive_profiles_module_id_idx").on(t.moduleId),
		index("adaptive_profiles_needs_support_idx").on(t.needsSupport),
		uniqueIndex("adaptive_profiles_user_module_idx").on(t.userId, t.moduleId),
	]
);

// Intervention tracking
export const interventions = pgTable(
	"interventions",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		userId: uuid("user_id")
			.notNull()
			.references(() => users.id, { onDelete: "cascade" }),
		moduleId: uuid("module_id").references(() => modules.id, { onDelete: "set null" }),

		// Type and severity
		interventionType: interventionTypeEnum("intervention_type").notNull(),
		severity: varchar("severity", { length: 20 }).notNull(), // low, medium, high

		// Trigger details
		triggerData: jsonb("trigger_data")
			.$type<{
				metric: string;
				value: number;
				threshold: number;
				context?: Record<string, unknown>;
			}>()
			.notNull(),

		// Actions taken
		actionsTaken: jsonb("actions_taken")
			.$type<
				{
					action: string;
					timestamp: string;
					details?: Record<string, unknown>;
				}[]
			>()
			.default([]),

		// Status
		status: interventionStatusEnum("status").default("pending").notNull(),

		// Outcome
		resolvedAt: timestamp("resolved_at", { withTimezone: true }),
		resolutionType: varchar("resolution_type", { length: 50 }), // improved, user_dismissed, timeout
		postInterventionScore: decimal("post_intervention_score", { precision: 5, scale: 2 }),

		createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
		updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(t) => [
		index("interventions_user_id_idx").on(t.userId),
		index("interventions_type_idx").on(t.interventionType),
		index("interventions_status_idx").on(t.status),
		index("interventions_created_at_idx").on(t.createdAt),
	]
);

// Adaptation log (audit trail of all adaptations)
export const adaptationLogs = pgTable(
	"adaptation_logs",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		userId: uuid("user_id")
			.notNull()
			.references(() => users.id, { onDelete: "cascade" }),
		moduleId: uuid("module_id").references(() => modules.id, { onDelete: "set null" }),

		// What changed
		adaptationType: varchar("adaptation_type", { length: 50 }).notNull(),

		// Before/after
		previousValue: jsonb("previous_value"),
		newValue: jsonb("new_value"),

		// Why it changed
		reason: text("reason"),
		triggerSource: varchar("trigger_source", { length: 50 }).notNull(), // daily_batch, assessment, badge, manual

		createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(t) => [
		index("adaptation_logs_user_id_idx").on(t.userId),
		index("adaptation_logs_created_at_idx").on(t.createdAt),
	]
);

/* =============================================================================
   7. STREAKS & DAILY LIMITS
   ============================================================================= */

export const streaks = pgTable(
	"streaks",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		userId: uuid("user_id")
			.notNull()
			.references(() => users.id, { onDelete: "cascade" })
			.unique(),

		// Current streak
		currentStreak: integer("current_streak").default(0).notNull(),
		streakStartDate: date("streak_start_date"),
		lastCompletedDate: date("last_completed_date"),

		// Records
		longestStreak: integer("longest_streak").default(0).notNull(),
		longestStreakStartDate: date("longest_streak_start_date"),
		longestStreakEndDate: date("longest_streak_end_date"),

		// Streak freeze tokens
		freezeTokensAvailable: smallint("freeze_tokens_available").default(0).notNull(),
		freezeTokensEarnedTotal: integer("freeze_tokens_earned_total").default(0).notNull(),
		freezeTokensUsedTotal: integer("freeze_tokens_used_total").default(0).notNull(),
		lastFreezeUsedAt: timestamp("last_freeze_used_at", { withTimezone: true }),

		// Grace day tracking
		graceDaysRemaining: smallint("grace_days_remaining").default(1).notNull(),
		graceDayUsedAt: timestamp("grace_day_used_at", { withTimezone: true }),

		// Stats
		totalDaysCompleted: integer("total_days_completed").default(0).notNull(),

		createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
		updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(t) => [
		index("streaks_user_id_idx").on(t.userId),
		index("streaks_current_streak_idx").on(t.currentStreak),
	]
);

// Streak history (for analytics and streaks broken)
export const streakHistory = pgTable(
	"streak_history",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		userId: uuid("user_id")
			.notNull()
			.references(() => users.id, { onDelete: "cascade" }),

		streakLength: integer("streak_length").notNull(),
		startDate: date("start_date").notNull(),
		endDate: date("end_date").notNull(),
		endReason: varchar("end_reason", { length: 30 }).notNull(), // broken, freeze_used, ongoing

		createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(t) => [
		index("streak_history_user_id_idx").on(t.userId),
		index("streak_history_streak_length_idx").on(t.streakLength),
	]
);

// Daily activity tracking (for limits enforcement)
export const dailyActivity = pgTable(
	"daily_activity",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		userId: uuid("user_id")
			.notNull()
			.references(() => users.id, { onDelete: "cascade" }),
		activityDate: date("activity_date").notNull(),

		// Daily limits tracking (for Starter plan)
		uniqueExercisesCompleted: smallint("unique_exercises_completed").default(0).notNull(),
		repetitionsUsed: smallint("repetitions_used").default(0).notNull(),

		// Completed exercises today (for unique count)
		completedExerciseIds: jsonb("completed_exercise_ids").$type<string[]>().default([]),

		// Daily featured exercise
		dailyFeaturedCompleted: boolean("daily_featured_completed").default(false).notNull(),
		dailyFeaturedCompletedAt: timestamp("daily_featured_completed_at", { withTimezone: true }),

		// Streak token earned today
		streakTokenEarned: boolean("streak_token_earned").default(false).notNull(),

		// Total time spent
		totalTimeSeconds: integer("total_time_seconds").default(0).notNull(),

		createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
		updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(t) => [
		index("daily_activity_user_id_idx").on(t.userId),
		index("daily_activity_date_idx").on(t.activityDate),
		uniqueIndex("daily_activity_user_date_idx").on(t.userId, t.activityDate),
	]
);

/* =============================================================================
   8. ACHIEVEMENTS & GAMIFICATION
   ============================================================================= */

export const achievements = pgTable(
	"achievements",
	{
		id: uuid("id").primaryKey().defaultRandom(),

		// Identity
		name: varchar("name", { length: 100 }).notNull(),
		slug: varchar("slug", { length: 50 }).notNull().unique(),
		description: text("description").notNull(),

		// Visual
		icon: varchar("icon", { length: 50 }),
		badgeImageUrl: text("badge_image_url"),

		// Category
		category: varchar("category", { length: 50 }).notNull(), // streak, completion, score, exploration, milestone, special

		// Criteria
		criteriaType: varchar("criteria_type", { length: 50 }).notNull(),
		criteriaValue: integer("criteria_value").notNull(),
		criteriaMetadata: jsonb("criteria_metadata").$type<{
			moduleId?: string;
			moduleSlug?: string;
			exerciseType?: string;
			scorePercentage?: number;
			level?: number;
		}>(),

		// Module-specific milestone badges
		moduleId: uuid("module_id").references(() => modules.id, { onDelete: "set null" }),
		isMilestoneBadge: boolean("is_milestone_badge").default(false).notNull(),
		milestoneLevel: smallint("milestone_level"), // 3, 6, 9, or 10

		// Rewards
		points: integer("points").default(0).notNull(),
		freezeTokenReward: smallint("freeze_token_reward").default(0).notNull(),

		// Display
		active: boolean("active").default(true).notNull(),
		secret: boolean("secret").default(false).notNull(),
		displayOrder: smallint("display_order").default(0).notNull(),

		createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
		updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(t) => [
		index("achievements_slug_idx").on(t.slug),
		index("achievements_category_idx").on(t.category),
		index("achievements_module_id_idx").on(t.moduleId),
	]
);

export const userAchievements = pgTable(
	"user_achievements",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		userId: uuid("user_id")
			.notNull()
			.references(() => users.id, { onDelete: "cascade" }),
		achievementId: uuid("achievement_id")
			.notNull()
			.references(() => achievements.id, { onDelete: "cascade" }),

		// Progressive achievements
		progress: integer("progress").default(0).notNull(),
		progressTarget: integer("progress_target").notNull(),

		// Earned
		earnedAt: timestamp("earned_at", { withTimezone: true }),

		// Notification sent
		notifiedAt: timestamp("notified_at", { withTimezone: true }),

		createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
		updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(t) => [
		index("user_achievements_user_id_idx").on(t.userId),
		index("user_achievements_achievement_id_idx").on(t.achievementId),
		index("user_achievements_earned_at_idx").on(t.earnedAt),
		uniqueIndex("user_achievements_user_achievement_idx").on(t.userId, t.achievementId),
	]
);

/* =============================================================================
   9. ASSESSMENTS (Standardized Tests)
   ============================================================================= */

// Assessment definitions
export const assessmentTypes = pgTable(
	"assessment_types",
	{
		id: uuid("id").primaryKey().defaultRandom(),

		name: varchar("name", { length: 100 }).notNull(),
		slug: varchar("slug", { length: 50 }).notNull().unique(), // watson_glaser, mdmq, crt, custom_pipeline
		description: text("description"),

		// Configuration
		durationMinutes: smallint("duration_minutes").notNull(),
		questionCount: smallint("question_count").notNull(),

		// Scoring
		scoringMethod: varchar("scoring_method", { length: 50 }).notNull(),
		maxScore: integer("max_score").notNull(),

		// Subscales (for MDMQ etc)
		subscales: jsonb("subscales")
			.$type<
				{
					name: string;
					description: string;
					maxScore: number;
				}[]
			>()
			.default([]),

		// Frequency
		frequencyDays: smallint("frequency_days").default(30).notNull(), // how often user can take

		active: boolean("active").default(true).notNull(),

		createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
		updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(t) => [index("assessment_types_slug_idx").on(t.slug)]
);

// User assessment attempts
export const assessmentAttempts = pgTable(
	"assessment_attempts",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		userId: uuid("user_id")
			.notNull()
			.references(() => users.id, { onDelete: "cascade" }),
		assessmentTypeId: uuid("assessment_type_id")
			.notNull()
			.references(() => assessmentTypes.id, { onDelete: "cascade" }),

		// Timing
		startedAt: timestamp("started_at", { withTimezone: true }).notNull(),
		completedAt: timestamp("completed_at", { withTimezone: true }),
		durationSeconds: integer("duration_seconds"),

		// Status
		status: varchar("status", { length: 20 }).default("in_progress").notNull(),

		// Overall score
		rawScore: integer("raw_score"),
		percentileRank: smallint("percentile_rank"), // 0-100

		// Subscale scores
		subscaleScores: jsonb("subscale_scores")
			.$type<
				{
					subscale: string;
					rawScore: number;
					scaledScore?: number;
					interpretation?: string;
				}[]
			>()
			.default([]),

		// Responses (full detail)
		responses: jsonb("responses")
			.$type<
				{
					questionId: string;
					response: unknown;
					score: number;
					timeSpentSeconds: number;
				}[]
			>()
			.default([]),

		// Triggered adaptations
		adaptationsTriggered: jsonb("adaptations_triggered")
			.$type<
				{
					moduleSlug: string;
					adaptationType: string;
					value: number;
				}[]
			>()
			.default([]),

		createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(t) => [
		index("assessment_attempts_user_id_idx").on(t.userId),
		index("assessment_attempts_type_id_idx").on(t.assessmentTypeId),
		index("assessment_attempts_completed_at_idx").on(t.completedAt),
	]
);

/* =============================================================================
   10. NOTIFICATIONS & PUSH
   ============================================================================= */

export const notifications = pgTable(
	"notifications",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		userId: uuid("user_id")
			.notNull()
			.references(() => users.id, { onDelete: "cascade" }),

		// Content
		type: varchar("type", { length: 50 }).notNull(),
		title: varchar("title", { length: 255 }).notNull(),
		body: text("body").notNull(),

		// Action
		actionUrl: text("action_url"),
		actionLabel: varchar("action_label", { length: 50 }),

		// Data payload
		data: jsonb("data").$type<Record<string, unknown>>(),

		// Status
		readAt: timestamp("read_at", { withTimezone: true }),
		dismissedAt: timestamp("dismissed_at", { withTimezone: true }),

		// Delivery channels
		channels: jsonb("channels")
			.$type<{
				inApp: boolean;
				push: boolean;
				email: boolean;
			}>()
			.default({ inApp: true, push: false, email: false })
			.notNull(),

		// Scheduling
		scheduledFor: timestamp("scheduled_for", { withTimezone: true }),
		sentAt: timestamp("sent_at", { withTimezone: true }),

		createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(t) => [
		index("notifications_user_id_idx").on(t.userId),
		index("notifications_type_idx").on(t.type),
		index("notifications_read_at_idx").on(t.readAt),
		index("notifications_created_at_idx").on(t.createdAt),
	]
);

export const pushSubscriptions = pgTable(
	"push_subscriptions",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		userId: uuid("user_id")
			.notNull()
			.references(() => users.id, { onDelete: "cascade" }),

		// Web Push subscription
		endpoint: text("endpoint").notNull(),
		keys: jsonb("keys")
			.$type<{
				p256dh: string;
				auth: string;
			}>()
			.notNull(),

		// Device info
		userAgent: text("user_agent"),
		deviceType: varchar("device_type", { length: 30 }),
		deviceName: varchar("device_name", { length: 100 }),

		// Status
		active: boolean("active").default(true).notNull(),
		lastUsedAt: timestamp("last_used_at", { withTimezone: true }),
		failureCount: smallint("failure_count").default(0).notNull(),
		lastFailureReason: text("last_failure_reason"),

		createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
		updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(t) => [
		index("push_subscriptions_user_id_idx").on(t.userId),
		index("push_subscriptions_active_idx").on(t.active),
		uniqueIndex("push_subscriptions_endpoint_idx").on(t.endpoint),
	]
);

/* =============================================================================
   11. FEEDBACK
   ============================================================================= */

export const exerciseFeedback = pgTable(
	"exercise_feedback",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		userId: uuid("user_id")
			.notNull()
			.references(() => users.id, { onDelete: "cascade" }),
		exerciseId: uuid("exercise_id")
			.notNull()
			.references(() => exercises.id, { onDelete: "cascade" }),
		attemptId: uuid("attempt_id").references(() => exerciseAttempts.id, { onDelete: "set null" }),

		// Rating
		rating: smallint("rating").notNull(), // 1-5

		// Feedback details
		feedbackType: varchar("feedback_type", { length: 30 }),
		comment: text("comment"),

		// Review status
		reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
		reviewedBy: uuid("reviewed_by"),
		reviewNotes: text("review_notes"),

		createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(t) => [
		index("exercise_feedback_user_id_idx").on(t.userId),
		index("exercise_feedback_exercise_id_idx").on(t.exerciseId),
		index("exercise_feedback_rating_idx").on(t.rating),
	]
);

export const appFeedback = pgTable(
	"app_feedback",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),

		// Feedback content
		type: varchar("type", { length: 30 }).notNull(),
		subject: varchar("subject", { length: 255 }),
		message: text("message").notNull(),

		// Context
		page: varchar("page", { length: 255 }),
		userAgent: text("user_agent"),
		screenSize: varchar("screen_size", { length: 20 }),

		// Contact (optional for anonymous)
		email: varchar("email", { length: 255 }),

		// Status
		status: varchar("status", { length: 20 }).default("new").notNull(),
		resolvedAt: timestamp("resolved_at", { withTimezone: true }),
		resolvedBy: uuid("resolved_by"),
		resolutionNotes: text("resolution_notes"),

		createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
		updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(t) => [
		index("app_feedback_user_id_idx").on(t.userId),
		index("app_feedback_type_idx").on(t.type),
		index("app_feedback_status_idx").on(t.status),
	]
);

/* =============================================================================
   12. GDPR & COMPLIANCE
   ============================================================================= */

// Consent tracking
export const userConsents = pgTable(
	"user_consents",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		userId: uuid("user_id")
			.notNull()
			.references(() => users.id, { onDelete: "cascade" }),

		// Consent type
		consentType: varchar("consent_type", { length: 50 }).notNull(), // terms, privacy, marketing, analytics
		consentVersion: varchar("consent_version", { length: 20 }).notNull(),

		// Status
		granted: boolean("granted").notNull(),
		grantedAt: timestamp("granted_at", { withTimezone: true }),
		revokedAt: timestamp("revoked_at", { withTimezone: true }),

		// Context
		ipAddress: varchar("ip_address", { length: 45 }),
		userAgent: text("user_agent"),

		createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(t) => [
		index("user_consents_user_id_idx").on(t.userId),
		index("user_consents_type_idx").on(t.consentType),
	]
);

// Data deletion requests (GDPR Article 17)
export const dataDeletionRequests = pgTable(
	"data_deletion_requests",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		userId: uuid("user_id")
			.notNull()
			.references(() => users.id, { onDelete: "cascade" }),

		// Request details
		requestedAt: timestamp("requested_at", { withTimezone: true }).defaultNow().notNull(),
		reason: text("reason"),

		// Processing
		status: varchar("status", { length: 30 }).default("pending").notNull(), // pending, processing, completed, failed
		processedAt: timestamp("processed_at", { withTimezone: true }),
		completedAt: timestamp("completed_at", { withTimezone: true }),

		// What was deleted
		deletedData: jsonb("deleted_data").$type<{
			tables: string[];
			recordCounts: Record<string, number>;
		}>(),

		// Errors if any
		errorDetails: text("error_details"),

		createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(t) => [
		index("data_deletion_requests_user_id_idx").on(t.userId),
		index("data_deletion_requests_status_idx").on(t.status),
	]
);

// Data export requests (GDPR Article 20)
export const dataExportRequests = pgTable(
	"data_export_requests",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		userId: uuid("user_id")
			.notNull()
			.references(() => users.id, { onDelete: "cascade" }),

		// Request
		requestedAt: timestamp("requested_at", { withTimezone: true }).defaultNow().notNull(),
		format: varchar("format", { length: 20 }).default("json").notNull(),

		// Processing
		status: varchar("status", { length: 30 }).default("pending").notNull(),
		processedAt: timestamp("processed_at", { withTimezone: true }),

		// Result
		downloadUrl: text("download_url"),
		expiresAt: timestamp("expires_at", { withTimezone: true }),
		fileSizeBytes: integer("file_size_bytes"),

		createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(t) => [
		index("data_export_requests_user_id_idx").on(t.userId),
		index("data_export_requests_status_idx").on(t.status),
	]
);

/* =============================================================================
   13. SYSTEM & CONFIGURATION
   ============================================================================= */

export const settings = pgTable(
	"settings",
	{
		id: uuid("id").primaryKey().defaultRandom(),

		key: varchar("key", { length: 100 }).notNull().unique(),
		value: jsonb("value").notNull(),
		valueType: varchar("value_type", { length: 20 }).notNull(),

		description: text("description"),
		category: varchar("category", { length: 50 }).default("general").notNull(),

		isPublic: boolean("is_public").default(false).notNull(),

		createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
		updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(t) => [index("settings_key_idx").on(t.key), index("settings_category_idx").on(t.category)]
);

export const featureFlags = pgTable(
	"feature_flags",
	{
		id: uuid("id").primaryKey().defaultRandom(),

		key: varchar("key", { length: 100 }).notNull().unique(),
		name: varchar("name", { length: 100 }).notNull(),
		description: text("description"),

		enabled: boolean("enabled").default(false).notNull(),

		// Targeting
		targetingRules: jsonb("targeting_rules").$type<{
			percentage?: number;
			userIds?: string[];
			subscriptionPlans?: string[];
			countries?: string[];
		}>(),

		startAt: timestamp("start_at", { withTimezone: true }),
		endAt: timestamp("end_at", { withTimezone: true }),

		createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
		updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(t) => [
		index("feature_flags_key_idx").on(t.key),
		index("feature_flags_enabled_idx").on(t.enabled),
	]
);

export const auditLogs = pgTable(
	"audit_logs",
	{
		id: uuid("id").primaryKey().defaultRandom(),

		// Actor
		userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
		actorType: varchar("actor_type", { length: 30 }).notNull(),

		// Action
		action: varchar("action", { length: 100 }).notNull(),
		resourceType: varchar("resource_type", { length: 50 }).notNull(),
		resourceId: uuid("resource_id"),

		// Details
		changes: jsonb("changes").$type<{
			before?: Record<string, unknown>;
			after?: Record<string, unknown>;
		}>(),
		metadata: jsonb("metadata").$type<Record<string, unknown>>(),

		// Context
		ipAddress: varchar("ip_address", { length: 45 }),
		userAgent: text("user_agent"),

		createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(t) => [
		index("audit_logs_user_id_idx").on(t.userId),
		index("audit_logs_action_idx").on(t.action),
		index("audit_logs_resource_idx").on(t.resourceType, t.resourceId),
		index("audit_logs_created_at_idx").on(t.createdAt),
	]
);

// Batch job tracking
export const batchJobs = pgTable(
	"batch_jobs",
	{
		id: uuid("id").primaryKey().defaultRandom(),

		jobType: varchar("job_type", { length: 50 }).notNull(), // daily_adaptation, streak_update, summary_compute

		startedAt: timestamp("started_at", { withTimezone: true }).notNull(),
		completedAt: timestamp("completed_at", { withTimezone: true }),

		status: varchar("status", { length: 20 }).default("running").notNull(),

		// Stats
		recordsProcessed: integer("records_processed").default(0).notNull(),
		recordsFailed: integer("records_failed").default(0).notNull(),

		// Errors
		errorDetails: jsonb("error_details")
			.$type<
				{
					message: string;
					stack?: string;
					userId?: string;
				}[]
			>()
			.default([]),

		createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(t) => [
		index("batch_jobs_job_type_idx").on(t.jobType),
		index("batch_jobs_status_idx").on(t.status),
		index("batch_jobs_started_at_idx").on(t.startedAt),
	]
);

/* =============================================================================
   RELATIONS
   ============================================================================= */

export const usersRelations = relations(users, ({ one, many }) => ({
	profile: one(userProfiles, {
		fields: [users.id],
		references: [userProfiles.userId],
	}),
	sessions: many(sessions),
	accounts: many(accounts),
	subscriptions: many(subscriptions),
	exerciseAttempts: many(exerciseAttempts),
	dailyAssignments: many(dailyAssignments),
	streak: one(streaks, {
		fields: [users.id],
		references: [streaks.userId],
	}),
	moduleProgress: many(moduleProgress),
	adaptiveProfiles: many(adaptiveProfiles),
	performanceSummaries: many(performanceSummaries),
	achievements: many(userAchievements),
	notifications: many(notifications),
	pushSubscriptions: many(pushSubscriptions),
	assessmentAttempts: many(assessmentAttempts),
	invoices: many(invoices),
	consents: many(userConsents),
	dailyActivity: many(dailyActivity),
}));

export const modulesRelations = relations(modules, ({ many }) => ({
	exercises: many(exercises),
	progress: many(moduleProgress),
	adaptiveProfiles: many(adaptiveProfiles),
	performanceSummaries: many(performanceSummaries),
	achievements: many(achievements),
}));

export const exercisesRelations = relations(exercises, ({ one, many }) => ({
	module: one(modules, {
		fields: [exercises.moduleId],
		references: [modules.id],
	}),
	attempts: many(exerciseAttempts),
	dailyAssignments: many(dailyAssignments),
	feedback: many(exerciseFeedback),
}));

export const subscriptionsRelations = relations(subscriptions, ({ one, many }) => ({
	user: one(users, {
		fields: [subscriptions.userId],
		references: [users.id],
	}),
	plan: one(plans, {
		fields: [subscriptions.planId],
		references: [plans.id],
	}),
	paymentEvents: many(paymentEvents),
	invoices: many(invoices),
}));

export const exerciseAttemptsRelations = relations(exerciseAttempts, ({ one }) => ({
	user: one(users, {
		fields: [exerciseAttempts.userId],
		references: [users.id],
	}),
	exercise: one(exercises, {
		fields: [exerciseAttempts.exerciseId],
		references: [exercises.id],
	}),
	module: one(modules, {
		fields: [exerciseAttempts.moduleId],
		references: [modules.id],
	}),
	dailyAssignment: one(dailyAssignments, {
		fields: [exerciseAttempts.dailyAssignmentId],
		references: [dailyAssignments.id],
	}),
}));

export const moduleProgressRelations = relations(moduleProgress, ({ one }) => ({
	user: one(users, {
		fields: [moduleProgress.userId],
		references: [users.id],
	}),
	module: one(modules, {
		fields: [moduleProgress.moduleId],
		references: [modules.id],
	}),
}));

export const adaptiveProfilesRelations = relations(adaptiveProfiles, ({ one }) => ({
	user: one(users, {
		fields: [adaptiveProfiles.userId],
		references: [users.id],
	}),
	module: one(modules, {
		fields: [adaptiveProfiles.moduleId],
		references: [modules.id],
	}),
}));

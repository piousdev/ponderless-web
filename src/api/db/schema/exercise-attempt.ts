import { relations } from "drizzle-orm";
import {
	index,
	integer,
	jsonb,
	pgTable,
	smallint,
	timestamp,
	uuid,
	varchar,
} from "drizzle-orm/pg-core";
import { dailyAssignment } from "./daily-assignment";
import { completionStatusEnum } from "./enum";
import { exercise } from "./exercise";
import { exerciseSession } from "./exercise-session";
import { module } from "./module";
import { sessionStepResponse } from "./session-step-response";
import { user } from "./user";

export const exerciseAttempt = pgTable(
	"exercise_attempt",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		userId: uuid("user_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		exerciseId: uuid("exercise_id")
			.notNull()
			.references(() => exercise.id, { onDelete: "cascade" }),
		moduleId: uuid("module_id")
			.notNull()
			.references(() => module.id, { onDelete: "cascade" }),
		dailyAssignmentId: uuid("daily_assignment_id").references(() => dailyAssignment.id, {
			onDelete: "set null",
		}),

		// Session context
		sessionId: uuid("session_id").references(() => exerciseSession.id, {
			onDelete: "set null",
		}),
		attemptNumber: smallint("attempt_number").default(1).notNull(), // 1st, 2nd, 3rd try today

		// Multi-step exercise progress (for causal_analysis, guided_analysis, etc.)
		currentStepIndex: smallint("current_step_index").default(0).notNull(), // 0-indexed
		totalSteps: smallint("total_steps"), // Cached from exercise.content.steps.length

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
		index("exercise_attempts_session_id_idx").on(t.sessionId),
		index("exercise_attempts_user_exercise_idx").on(t.userId, t.exerciseId),
		index("exercise_attempts_completed_at_idx").on(t.completedAt),
		index("exercise_attempts_status_idx").on(t.status),
		index("exercise_attempts_created_at_idx").on(t.createdAt),
	]
);

export const exerciseAttemptRelations = relations(exerciseAttempt, ({ one, many }) => ({
	user: one(user, {
		fields: [exerciseAttempt.userId],
		references: [user.id],
	}),
	exercise: one(exercise, {
		fields: [exerciseAttempt.exerciseId],
		references: [exercise.id],
	}),
	module: one(module, {
		fields: [exerciseAttempt.moduleId],
		references: [module.id],
	}),
	session: one(exerciseSession, {
		fields: [exerciseAttempt.sessionId],
		references: [exerciseSession.id],
	}),
	dailyAssignment: one(dailyAssignment, {
		fields: [exerciseAttempt.dailyAssignmentId],
		references: [dailyAssignment.id],
	}),
	stepResponses: many(sessionStepResponse),
}));

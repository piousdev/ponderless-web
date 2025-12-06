import { relations } from "drizzle-orm";
import {
	decimal,
	index,
	integer,
	pgTable,
	smallint,
	timestamp,
	uniqueIndex,
	uuid,
} from "drizzle-orm/pg-core";
import { fsrsStateEnum } from "./enum";
import { exercise } from "./exercise";
import { user } from "./user";

/**
 * Stores FSRS (Free Spaced Repetition Scheduler) card state per user per exercise.
 * This enables scientifically-backed spaced repetition scheduling based on
 * individual memory patterns rather than simple time-based rules.
 *
 * FSRS Card Properties:
 * - stability: How long (in days) the memory will last at 90% retrievability
 * - difficulty: Inherent difficulty of the item (0-1 scale, higher = harder)
 * - due: Next scheduled review date
 * - last_review: Date of most recent review
 * - reps: Total number of successful reviews
 * - lapses: Number of times the card was forgotten
 * - state: Current learning state (new, learning, review, relearning)
 */
export const exerciseFsrsState = pgTable(
	"exercise_fsrs_state",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		userId: uuid("user_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		exerciseId: uuid("exercise_id")
			.notNull()
			.references(() => exercise.id, { onDelete: "cascade" }),

		// FSRS Core Parameters
		stability: decimal("stability", { precision: 10, scale: 4 }).default("0").notNull(),
		difficulty: decimal("difficulty", { precision: 5, scale: 4 }).default("0").notNull(),

		// Scheduling
		due: timestamp("due", { withTimezone: true }).notNull(),
		lastReview: timestamp("last_review", { withTimezone: true }),

		// Learning state tracking
		state: fsrsStateEnum("state").default("new").notNull(),
		learningSteps: smallint("learning_steps").default(0).notNull(),

		// History counters
		reps: integer("reps").default(0).notNull(),
		lapses: integer("lapses").default(0).notNull(),
		elapsedDays: integer("elapsed_days").default(0).notNull(),
		scheduledDays: integer("scheduled_days").default(0).notNull(),

		// Performance tracking
		lastRating: smallint("last_rating"), // 1=Again, 2=Hard, 3=Good, 4=Easy
		lastScore: smallint("last_score"), // 0-100 from exercise attempt

		// Retrievability (calculated field for queries)
		retrievability: decimal("retrievability", { precision: 5, scale: 4 }),

		createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
		updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(t) => [
		index("exercise_fsrs_state_user_id_idx").on(t.userId),
		index("exercise_fsrs_state_exercise_id_idx").on(t.exerciseId),
		index("exercise_fsrs_state_due_idx").on(t.due),
		index("exercise_fsrs_state_state_idx").on(t.state),
		uniqueIndex("exercise_fsrs_state_user_exercise_idx").on(t.userId, t.exerciseId),
	]
);

export const exerciseFsrsStateRelations = relations(exerciseFsrsState, ({ one }) => ({
	user: one(user, {
		fields: [exerciseFsrsState.userId],
		references: [user.id],
	}),
	exercise: one(exercise, {
		fields: [exerciseFsrsState.exerciseId],
		references: [exercise.id],
	}),
}));

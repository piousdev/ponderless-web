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
import { assessmentType } from "./assessment-type";
import { user } from "./user";

export const assessmentAttempt = pgTable(
	"assessment_attempt",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		userId: uuid("user_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		assessmentTypeId: uuid("assessment_type_id")
			.notNull()
			.references(() => assessmentType.id, { onDelete: "cascade" }),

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
		index("assessment_attempt_user_id_idx").on(t.userId),
		index("assessment_attempt_type_id_idx").on(t.assessmentTypeId),
		index("assessment_attempt_completed_at_idx").on(t.completedAt),
	]
);

import {
	boolean,
	index,
	integer,
	jsonb,
	pgTable,
	smallint,
	text,
	timestamp,
	uuid,
	varchar,
} from "drizzle-orm/pg-core";

export const assessmentType = pgTable(
	"assessment_type",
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
	(t) => [index("assessment_type_slug_idx").on(t.slug)]
);

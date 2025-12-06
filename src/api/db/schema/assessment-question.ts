import {
	boolean,
	index,
	jsonb,
	numeric,
	pgTable,
	smallint,
	text,
	timestamp,
	uuid,
	varchar,
} from "drizzle-orm/pg-core";
import { assessmentType } from "./assessment-type";

/**
 * Assessment questions with weighted scoring support.
 * Supports reverse scoring and subscale assignment for complex assessments like MDMQ.
 */
export const assessmentQuestion = pgTable(
	"assessment_question",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		assessmentTypeId: uuid("assessment_type_id")
			.notNull()
			.references(() => assessmentType.id, { onDelete: "cascade" }),

		// Question ordering
		questionNumber: smallint("question_number").notNull(),

		// Question content
		text: text("text").notNull(),
		description: text("description"), // Optional additional context

		// Question type
		questionType: varchar("question_type", { length: 30 }).default("likert").notNull(), // likert, multiple_choice, true_false, open_ended

		// Answer options (for likert/multiple choice)
		options: jsonb("options")
			.$type<
				{
					value: number;
					label: string;
					description?: string;
				}[]
			>()
			.default([]),

		// Scoring configuration
		subscale: varchar("subscale", { length: 50 }), // Which subscale this question belongs to
		weight: numeric("weight", { precision: 4, scale: 2 }).default("1.00").notNull(), // Question weight for scoring
		reverseScored: boolean("reverse_scored").default(false).notNull(), // Whether to reverse score this question
		maxScore: smallint("max_score").notNull(), // Maximum score for this question

		// Metadata
		active: boolean("active").default(true).notNull(),
		createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
		updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(t) => [
		index("assessment_question_type_id_idx").on(t.assessmentTypeId),
		index("assessment_question_subscale_idx").on(t.subscale),
		index("assessment_question_number_idx").on(t.assessmentTypeId, t.questionNumber),
	]
);

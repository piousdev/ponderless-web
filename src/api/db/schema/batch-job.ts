import { index, integer, jsonb, pgTable, timestamp, uuid, varchar } from "drizzle-orm/pg-core";

export const batchJob = pgTable(
	"batch_job",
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
		index("batch_job_job_type_idx").on(t.jobType),
		index("batch_job_status_idx").on(t.status),
		index("batch_job_started_at_idx").on(t.startedAt),
	]
);

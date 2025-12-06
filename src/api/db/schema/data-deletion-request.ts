import { index, jsonb, pgTable, text, timestamp, uuid, varchar } from "drizzle-orm/pg-core";
import { user } from "./user";

export const dataDeletionRequest = pgTable(
	"data_deletion_request",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		userId: uuid("user_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),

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
		index("data_deletion_request_user_id_idx").on(t.userId),
		index("data_deletion_request_status_idx").on(t.status),
	]
);

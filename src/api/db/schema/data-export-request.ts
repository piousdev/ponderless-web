import { index, integer, pgTable, text, timestamp, uuid, varchar } from "drizzle-orm/pg-core";
import { user } from "./user";

export const dataExportRequest = pgTable(
	"data_export_request",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		userId: uuid("user_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),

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
		index("data_export_request_user_id_idx").on(t.userId),
		index("data_export_request_status_idx").on(t.status),
	]
);

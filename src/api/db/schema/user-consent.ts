import { boolean, index, pgTable, text, timestamp, uuid, varchar } from "drizzle-orm/pg-core";
import { user } from "./user";

export const userConsent = pgTable(
	"user_consent",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		userId: uuid("user_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),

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
		index("user_consent_user_id_idx").on(t.userId),
		index("user_consent_type_idx").on(t.consentType),
	]
);

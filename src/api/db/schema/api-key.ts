import { index, jsonb, pgTable, text, timestamp, uuid, varchar } from "drizzle-orm/pg-core";
import { user } from "./user";

export const apiKey = pgTable(
	"api_key",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		userId: uuid("user_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),

		// Key identification
		name: varchar("name", { length: 100 }).notNull(),
		keyPrefix: varchar("key_prefix", { length: 12 }).notNull(), // First 8 chars for identification
		keyHash: text("key_hash").notNull(), // Hashed key for verification

		// Permissions
		scopes: jsonb("scopes").$type<string[]>().default(["read"]).notNull(),

		// Expiration
		expiresAt: timestamp("expires_at", { withTimezone: true }),

		// Usage tracking
		lastUsedAt: timestamp("last_used_at", { withTimezone: true }),
		lastUsedIp: varchar("last_used_ip", { length: 45 }),

		// Status
		revokedAt: timestamp("revoked_at", { withTimezone: true }),

		createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(t) => [
		index("api_key_user_id_idx").on(t.userId),
		index("api_key_key_prefix_idx").on(t.keyPrefix),
		index("api_key_revoked_at_idx").on(t.revokedAt),
	]
);

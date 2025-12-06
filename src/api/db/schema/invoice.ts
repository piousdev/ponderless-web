import {
	date,
	decimal,
	index,
	integer,
	pgTable,
	text,
	timestamp,
	uuid,
	varchar,
} from "drizzle-orm/pg-core";
import { subscription } from "./subscription";
import { user } from "./user";

export const invoice = pgTable(
	"invoice",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		userId: uuid("user_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		subscriptionId: uuid("subscription_id").references(() => subscription.id, {
			onDelete: "set null",
		}),

		// Creem
		creemInvoiceId: varchar("creem_invoice_id", { length: 100 }).unique(),

		// Invoice details
		invoiceNumber: varchar("invoice_number", { length: 50 }),
		status: varchar("status", { length: 30 }).notNull(), // draft, open, paid, void, uncollectible

		// Amounts (in cents)
		subtotalCents: integer("subtotal_cents").notNull(),
		taxCents: integer("tax_cents").default(0).notNull(),
		totalCents: integer("total_cents").notNull(),
		currency: varchar("currency", { length: 3 }).default("EUR").notNull(),

		// VAT (EU compliance)
		vatRate: decimal("vat_rate", { precision: 5, scale: 2 }),
		vatNumber: varchar("vat_number", { length: 50 }),
		vatCountry: varchar("vat_country", { length: 2 }),

		// Dates
		invoiceDate: date("invoice_date").notNull(),
		dueDate: date("due_date"),
		paidAt: timestamp("paid_at", { withTimezone: true }),

		// PDF
		invoiceUrl: text("invoice_url"),

		createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
		updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(t) => [
		index("invoice_user_id_idx").on(t.userId),
		index("invoice_status_idx").on(t.status),
		index("invoice_invoice_date_idx").on(t.invoiceDate),
	]
);

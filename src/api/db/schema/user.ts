import { relations } from "drizzle-orm";
import { boolean, index, pgTable, text, timestamp, uuid, varchar } from "drizzle-orm/pg-core";
import { account } from "./account";
import { adaptiveProfile } from "./adaptive-profile";
import { assessmentAttempt } from "./assessment-attempt";
import { dailyActivity } from "./daily-activity";
import { dailyAssignment } from "./daily-assignment";
import { exerciseAttempt } from "./exercise-attempt";
import { invoice } from "./invoice";
import { moduleProgress } from "./module-progress";
import { notification } from "./notification";
import { performanceSummary } from "./performance-summary";
import { pushSubscription } from "./push-subscription";
import { session } from "./session";
import { streak } from "./streak";
import { subscription } from "./subscription";
import { twoFactor } from "./two-factor";
import { userAchievement } from "./user-achievement";
import { userConsent } from "./user-consent";
import { userProfile } from "./user-profile";

export const user = pgTable(
	"user",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		email: varchar("email", { length: 255 }).notNull().unique(),
		emailVerified: boolean("email_verified").default(false).notNull(),
		name: varchar("name", { length: 255 }),
		image: text("image"),
		role: text("role", { enum: ["super_admin", "admin", "moderator", "premium", "user"] })
			.default("user")
			.notNull(),
		// Admin plugin fields
		banned: boolean("banned").default(false),
		banReason: text("ban_reason"),
		banExpires: timestamp("ban_expires", { withTimezone: true }),
		// Two-factor plugin field (stored on user for quick access)
		twoFactorEnabled: boolean("two_factor_enabled").default(false),
		createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
		updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(t) => [index("user_email_idx").on(t.email), index("user_created_at_idx").on(t.createdAt)]
);

export const userRelations = relations(user, ({ one, many }) => ({
	profile: one(userProfile, {
		fields: [user.id],
		references: [userProfile.userId],
	}),
	sessions: many(session),
	accounts: many(account),
	subscriptions: many(subscription),
	exerciseAttempts: many(exerciseAttempt),
	dailyAssignments: many(dailyAssignment),
	streak: one(streak, {
		fields: [user.id],
		references: [streak.userId],
	}),
	moduleProgress: many(moduleProgress),
	adaptiveProfiles: many(adaptiveProfile),
	performanceSummaries: many(performanceSummary),
	achievements: many(userAchievement),
	notifications: many(notification),
	pushSubscriptions: many(pushSubscription),
	assessmentAttempts: many(assessmentAttempt),
	invoices: many(invoice),
	consents: many(userConsent),
	dailyActivity: many(dailyActivity),
	twoFactor: one(twoFactor, {
		fields: [user.id],
		references: [twoFactor.userId],
	}),
}));

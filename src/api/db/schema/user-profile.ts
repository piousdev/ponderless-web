import {
	boolean,
	index,
	jsonb,
	pgTable,
	smallint,
	time,
	timestamp,
	uuid,
	varchar,
} from "drizzle-orm/pg-core";
import { user } from "./user";

export const userProfile = pgTable(
	"user_profile",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		userId: uuid("user_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" })
			.unique(),

		// Locale & timezone
		timezone: varchar("timezone", { length: 50 }).default("Europe/Brussels").notNull(),
		locale: varchar("locale", { length: 10 }).default("en").notNull(),
		country: varchar("country", { length: 2 }), // ISO 3166-1 alpha-2

		// Onboarding
		onboardingCompletedAt: timestamp("onboarding_completed_at", { withTimezone: true }),
		onboardingStep: smallint("onboarding_step").default(0).notNull(),
		onboardingData: jsonb("onboarding_data").$type<{
			goals?: string[];
			experienceLevel?: string;
			learningStyle?: string;
			availableTime?: number;
		}>(),

		// Notification preferences
		dailyReminderEnabled: boolean("daily_reminder_enabled").default(true).notNull(),
		dailyReminderTime: time("daily_reminder_time").default("09:00").notNull(),
		weekendRemindersEnabled: boolean("weekend_reminders_enabled").default(true).notNull(),
		emailNotificationsEnabled: boolean("email_notifications_enabled").default(true).notNull(),
		pushNotificationsEnabled: boolean("push_notifications_enabled").default(true).notNull(),
		notificationRetentionDays: smallint("notification_retention_days").default(30).notNull(),

		// Learning preferences
		preferredDifficulty: varchar("preferred_difficulty", { length: 20 })
			.default("adaptive")
			.notNull(),
		dailyGoalMinutes: smallint("daily_goal_minutes").default(2).notNull(),
		focusModules: jsonb("focus_modules").$type<string[]>().default([]),

		// Acquisition tracking
		referralSource: varchar("referral_source", { length: 100 }),
		referralCode: varchar("referral_code", { length: 50 }),
		utmSource: varchar("utm_source", { length: 100 }),
		utmMedium: varchar("utm_medium", { length: 100 }),
		utmCampaign: varchar("utm_campaign", { length: 100 }),
		utmContent: varchar("utm_content", { length: 100 }),
		utmTerm: varchar("utm_term", { length: 100 }),

		createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
		updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(t) => [index("user_profile_user_id_idx").on(t.userId)]
);

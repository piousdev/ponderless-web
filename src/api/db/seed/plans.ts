import { db } from "../index";
import { plan } from "../schema/plan";

type InsertPlan = typeof plan.$inferInsert;

/**
 * Plan features type matching the schema's JSONB structure.
 * Extracted for type safety when defining plan data.
 */
type PlanFeatures = {
	dailyExerciseLimit: number | null;
	dailyRepetitionLimit: number | null;
	moduleAccess: string[] | "all";
	extendedModeEnabled: boolean;
	aiCoachEnabled: boolean;
	offlineModeEnabled: boolean;
	progressAnalytics: boolean;
	streakProtection: boolean;
	prioritySupport: boolean;
};

/**
 * Starter and Premium subscription plans.
 *
 * Pricing (from spec):
 * - Starter: €12/month (1200 cents)
 * - Premium: €48/month (4800 cents)
 *
 * Note: Standard tier (€28/month) intentionally omitted for MVP.
 * Will be added post-launch based on user feedback.
 */
const subscriptionPlans: InsertPlan[] = [
	{
		name: "Starter",
		slug: "starter",
		description:
			"Build better thinking habits with daily exercises. Perfect for beginners looking to develop foundational cognitive skills at their own pace.",
		priceCents: 1200,
		currency: "EUR",
		interval: "monthly",
		intervalCount: 1,
		trialDays: 7,
		features: {
			dailyExerciseLimit: 3,
			dailyRepetitionLimit: 9,
			moduleAccess: "all",
			extendedModeEnabled: false,
			aiCoachEnabled: false,
			offlineModeEnabled: false,
			progressAnalytics: false,
			streakProtection: false,
			prioritySupport: false,
		} satisfies PlanFeatures,
		active: true,
		displayOrder: 1,
		highlighted: false,
	},
	{
		name: "Starter Annual",
		slug: "starter-annual",
		description:
			"Build better thinking habits with daily exercises. Perfect for beginners looking to develop foundational cognitive skills at their own pace. Save 17% with annual billing.",
		priceCents: 12000,
		currency: "EUR",
		interval: "yearly",
		intervalCount: 1,
		trialDays: 7,
		features: {
			dailyExerciseLimit: 3,
			dailyRepetitionLimit: 9,
			moduleAccess: "all",
			extendedModeEnabled: false,
			aiCoachEnabled: false,
			offlineModeEnabled: false,
			progressAnalytics: false,
			streakProtection: false,
			prioritySupport: false,
		} satisfies PlanFeatures,
		active: true,
		displayOrder: 2,
		highlighted: false,
	},
	{
		name: "Premium",
		slug: "premium",
		description:
			"Master your complete thinking process with unlimited exercises, AI coaching, and advanced features. Ideal for professionals and serious learners committed to cognitive excellence.",
		priceCents: 4800,
		currency: "EUR",
		interval: "monthly",
		intervalCount: 1,
		trialDays: 7,
		features: {
			dailyExerciseLimit: null,
			dailyRepetitionLimit: null,
			moduleAccess: "all",
			extendedModeEnabled: true,
			aiCoachEnabled: true,
			offlineModeEnabled: true,
			progressAnalytics: true,
			streakProtection: true,
			prioritySupport: true,
		} satisfies PlanFeatures,
		active: true,
		displayOrder: 3,
		highlighted: true,
	},
	{
		name: "Premium Annual",
		slug: "premium-annual",
		description:
			"Master your complete thinking process with unlimited exercises, AI coaching, and advanced features. Save 17% with annual billing.",
		priceCents: 48000,
		currency: "EUR",
		interval: "yearly",
		intervalCount: 1,
		trialDays: 7,
		features: {
			dailyExerciseLimit: null,
			dailyRepetitionLimit: null,
			moduleAccess: "all",
			extendedModeEnabled: true,
			aiCoachEnabled: true,
			offlineModeEnabled: true,
			progressAnalytics: true,
			streakProtection: true,
			prioritySupport: true,
		} satisfies PlanFeatures,
		active: true,
		displayOrder: 4,
		highlighted: false,
	},
];

/**
 * Seeds subscription plans into the database.
 * Uses upsert (onConflictDoUpdate) on slug for idempotent re-runs.
 */
export async function seedPlans(): Promise<void> {
	console.log("Seeding plans...");

	for (const p of subscriptionPlans) {
		await db
			.insert(plan)
			.values(p)
			.onConflictDoUpdate({
				target: plan.slug,
				set: {
					name: p.name,
					description: p.description,
					priceCents: p.priceCents,
					currency: p.currency,
					interval: p.interval,
					intervalCount: p.intervalCount,
					trialDays: p.trialDays,
					features: p.features,
					active: p.active,
					displayOrder: p.displayOrder,
					highlighted: p.highlighted,
					updatedAt: new Date(),
				},
			});
	}

	console.log(`Seeded ${subscriptionPlans.length} plans`);
}

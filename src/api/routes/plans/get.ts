import { eq } from "drizzle-orm";
import type { Context } from "hono";
import { db } from "../../db";
import { plan } from "../../db/schema";
import { BillingErrors } from "../../lib/errors/billing";
import { PlanSlugParamSchema } from "../../lib/validations/billing";

/**
 * GET /api/plans - List all active plans with features.
 * Public endpoint - no authentication required.
 */
export async function listPlans(c: Context): Promise<Response> {
	const plans = await db
		.select({
			id: plan.id,
			name: plan.name,
			slug: plan.slug,
			description: plan.description,
			priceCents: plan.priceCents,
			currency: plan.currency,
			interval: plan.interval,
			intervalCount: plan.intervalCount,
			trialDays: plan.trialDays,
			features: plan.features,
			highlighted: plan.highlighted,
			displayOrder: plan.displayOrder,
		})
		.from(plan)
		.where(eq(plan.active, true))
		.orderBy(plan.displayOrder);

	// Transform price from cents to decimal for API response
	const transformedPlans = plans.map((p) => ({
		...p,
		price: p.priceCents / 100,
		priceCents: undefined, // Remove raw cents from response
	}));

	return c.json({
		success: true,
		plans: transformedPlans,
	});
}

/**
 * GET /api/plans/:slug - Get single plan by slug.
 * Public endpoint - no authentication required.
 */
export async function getPlanBySlug(c: Context): Promise<Response> {
	const parseResult = PlanSlugParamSchema.safeParse({ slug: c.req.param("slug") });

	if (!parseResult.success) {
		return c.json(
			{
				error: "Invalid slug",
				details: parseResult.error.flatten().fieldErrors,
			},
			400
		);
	}

	const { slug } = parseResult.data;

	const [foundPlan] = await db
		.select({
			id: plan.id,
			name: plan.name,
			slug: plan.slug,
			description: plan.description,
			priceCents: plan.priceCents,
			currency: plan.currency,
			interval: plan.interval,
			intervalCount: plan.intervalCount,
			trialDays: plan.trialDays,
			features: plan.features,
			highlighted: plan.highlighted,
			displayOrder: plan.displayOrder,
			active: plan.active,
		})
		.from(plan)
		.where(eq(plan.slug, slug))
		.limit(1);

	if (!foundPlan) {
		throw BillingErrors.planNotFound();
	}

	if (!foundPlan.active) {
		throw BillingErrors.planNotActive();
	}

	// Transform price from cents to decimal for API response
	const transformedPlan = {
		...foundPlan,
		price: foundPlan.priceCents / 100,
		priceCents: undefined,
		active: undefined, // Don't expose internal flag
	};

	return c.json({
		success: true,
		plan: transformedPlan,
	});
}

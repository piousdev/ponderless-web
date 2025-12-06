import { z } from "zod";
import { PaginationQuerySchema } from "./user";

// ============================================================================
// 4.1 Plan Schemas
// ============================================================================

/**
 * Plan features structure.
 */
export const PlanFeaturesSchema = z.object({
	dailyExerciseLimit: z.number().int().positive().nullable(),
	dailyRepetitionLimit: z.number().int().positive().nullable(),
	moduleAccess: z.union([z.array(z.uuid()), z.literal("all")]),
	extendedModeEnabled: z.boolean(),
	aiCoachEnabled: z.boolean(),
	offlineModeEnabled: z.boolean(),
	progressAnalytics: z.boolean(),
	streakProtection: z.boolean(),
	prioritySupport: z.boolean(),
});

export type PlanFeatures = z.infer<typeof PlanFeaturesSchema>;

// ============================================================================
// 4.2 Checkout Schemas
// ============================================================================

/**
 * POST /subscriptions/checkout - Create checkout session
 */
export const CreateCheckoutSchema = z.object({
	planId: z.uuid("Invalid plan ID"),
	requestId: z
		.uuid("Invalid request ID")
		.optional()
		.describe("Idempotency key to prevent duplicate checkouts"),
	successUrl: z.url("Invalid success URL").optional(),
	cancelUrl: z.url("Invalid cancel URL").optional(),
});

export type CreateCheckoutInput = z.infer<typeof CreateCheckoutSchema>;

// ============================================================================
// 4.3 Subscription Management Schemas
// ============================================================================

/**
 * POST /subscriptions/cancel - Cancel subscription
 */
export const CancelSubscriptionSchema = z.object({
	reason: z
		.enum([
			"too_expensive",
			"not_using",
			"missing_features",
			"found_alternative",
			"technical_issues",
			"other",
		])
		.optional(),
	feedback: z.string().max(1000).optional(),
	immediate: z.boolean().optional().default(false),
});

export type CancelSubscriptionInput = z.infer<typeof CancelSubscriptionSchema>;

/**
 * Proration behavior for plan changes.
 */
export const ProrationBehaviorSchema = z.enum([
	"immediate", // Charge/credit immediately
	"next_invoice", // Apply to next invoice
	"none", // No proration, change on next cycle
]);

export type ProrationBehavior = z.infer<typeof ProrationBehaviorSchema>;

/**
 * POST /subscriptions/change-plan - Change subscription plan
 */
export const ChangePlanSchema = z.object({
	newPlanId: z.uuid("Invalid plan ID"),
	prorationBehavior: ProrationBehaviorSchema.optional().default("next_invoice"),
});

export type ChangePlanInput = z.infer<typeof ChangePlanSchema>;

// ============================================================================
// 4.4 Invoice Schemas
// ============================================================================

/**
 * GET /invoices - List invoices query params
 */
export const InvoiceQuerySchema = PaginationQuerySchema.extend({
	status: z.enum(["draft", "open", "paid", "void", "uncollectible"]).optional(),
	from: z.coerce.date().optional(),
	to: z.coerce.date().optional(),
});

export type InvoiceQueryInput = z.infer<typeof InvoiceQuerySchema>;

// ============================================================================
// 4.5 Webhook Schemas
// ============================================================================

/**
 * Creem webhook event types.
 */
export const CreemEventTypeSchema = z.enum([
	"checkout.completed",
	"subscription.active",
	"subscription.paid",
	"subscription.canceled",
	"subscription.expired",
	"subscription.paused",
	"subscription.resumed",
	"dispute.created",
]);

export type CreemEventType = z.infer<typeof CreemEventTypeSchema>;

/**
 * Base Creem webhook event structure.
 */
export const CreemWebhookEventSchema = z.object({
	id: z.string(),
	eventType: CreemEventTypeSchema,
	created_at: z.number(),
	object: z.record(z.string(), z.unknown()),
});

export type CreemWebhookEvent = z.infer<typeof CreemWebhookEventSchema>;

/**
 * Creem product in webhook payload.
 */
export const CreemProductSchema = z.object({
	id: z.string(),
	name: z.string(),
	description: z.string().nullable().optional(),
	price: z.number(),
	currency: z.string(),
	billing_type: z.string(),
	billing_period: z.string(),
	status: z.string(),
});

/**
 * Creem customer in webhook payload.
 */
export const CreemCustomerSchema = z.object({
	id: z.string(),
	email: z.email(),
	name: z.string().nullable().optional(),
	country: z.string().nullable().optional(),
});

/**
 * Creem subscription in webhook payload.
 */
export const CreemSubscriptionSchema = z.object({
	id: z.string(),
	object: z.literal("subscription"),
	product: z.union([z.string(), CreemProductSchema]),
	customer: z.union([z.string(), CreemCustomerSchema]),
	status: z.enum(["active", "canceled", "unpaid", "paused", "trialing"]),
	current_period_start_date: z.string().optional(),
	current_period_end_date: z.string().optional(),
	canceled_at: z.string().nullable().optional(),
	metadata: z.record(z.string(), z.unknown()).optional(),
});

/**
 * Checkout completed event payload.
 */
export const CheckoutCompletedPayloadSchema = z.object({
	id: z.string(),
	object: z.literal("checkout"),
	request_id: z.string().optional(),
	order: z.object({
		id: z.string(),
		customer: z.string(),
		product: z.string(),
		amount: z.number(),
		currency: z.string(),
		status: z.string(),
	}),
	product: CreemProductSchema,
	customer: CreemCustomerSchema,
	subscription: CreemSubscriptionSchema,
	metadata: z.record(z.string(), z.unknown()).optional(),
});

export type CheckoutCompletedPayload = z.infer<typeof CheckoutCompletedPayloadSchema>;

/**
 * Subscription event payload (active, paid, canceled, etc.).
 */
export const SubscriptionEventPayloadSchema = CreemSubscriptionSchema.extend({
	product: CreemProductSchema,
	customer: CreemCustomerSchema,
	last_transaction_id: z.string().optional(),
	last_transaction_date: z.string().optional(),
	next_transaction_date: z.string().optional(),
});

export type SubscriptionEventPayload = z.infer<typeof SubscriptionEventPayloadSchema>;

// ============================================================================
// 4.6 Subscription Status
// ============================================================================

/**
 * Valid subscription statuses.
 */
export const SubscriptionStatusSchema = z.enum([
	"trialing",
	"active",
	"past_due",
	"paused",
	"canceled",
	"expired",
]);

export type SubscriptionStatus = z.infer<typeof SubscriptionStatusSchema>;

// ============================================================================
// 4.7 Path Parameters
// ============================================================================

/**
 * Plan slug parameter.
 */
export const PlanSlugParamSchema = z.object({
	slug: z.string().min(1).max(50),
});

export type PlanSlugParam = z.infer<typeof PlanSlugParamSchema>;

/**
 * Invoice ID parameter.
 */
export const InvoiceIdParamSchema = z.object({
	id: z.uuid("Invalid invoice ID"),
});

export type InvoiceIdParam = z.infer<typeof InvoiceIdParamSchema>;

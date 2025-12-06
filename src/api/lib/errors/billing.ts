import { HTTPException } from "hono/http-exception";

/**
 * Standardized billing error codes.
 * Used for client-side error handling and display.
 */
export const BillingErrorCode = {
	// Subscription errors
	SUBSCRIPTION_NOT_FOUND: "SUBSCRIPTION_NOT_FOUND",
	SUBSCRIPTION_ALREADY_ACTIVE: "SUBSCRIPTION_ALREADY_ACTIVE",
	SUBSCRIPTION_ALREADY_CANCELED: "SUBSCRIPTION_ALREADY_CANCELED",
	SUBSCRIPTION_ALREADY_PAUSED: "SUBSCRIPTION_ALREADY_PAUSED",
	SUBSCRIPTION_NOT_PAUSED: "SUBSCRIPTION_NOT_PAUSED",
	SUBSCRIPTION_NOT_CANCELABLE: "SUBSCRIPTION_NOT_CANCELABLE",
	SUBSCRIPTION_EXPIRED: "SUBSCRIPTION_EXPIRED",

	// Plan errors
	PLAN_NOT_FOUND: "PLAN_NOT_FOUND",
	PLAN_NOT_ACTIVE: "PLAN_NOT_ACTIVE",
	SAME_PLAN: "SAME_PLAN",
	DOWNGRADE_NOT_ALLOWED: "DOWNGRADE_NOT_ALLOWED",

	// Payment errors
	PAYMENT_FAILED: "PAYMENT_FAILED",
	PAYMENT_REQUIRED: "PAYMENT_REQUIRED",
	CHECKOUT_FAILED: "CHECKOUT_FAILED",

	// Limit errors
	DAILY_EXERCISE_LIMIT_EXCEEDED: "DAILY_EXERCISE_LIMIT_EXCEEDED",
	DAILY_REPETITION_LIMIT_EXCEEDED: "DAILY_REPETITION_LIMIT_EXCEEDED",
	FEATURE_NOT_AVAILABLE: "FEATURE_NOT_AVAILABLE",

	// Upgrade required
	UPGRADE_REQUIRED: "UPGRADE_REQUIRED",
	PAUSE_NOT_AVAILABLE: "PAUSE_NOT_AVAILABLE",

	// Invoice errors
	INVOICE_NOT_FOUND: "INVOICE_NOT_FOUND",

	// Webhook errors
	WEBHOOK_SIGNATURE_INVALID: "WEBHOOK_SIGNATURE_INVALID",
	WEBHOOK_TIMESTAMP_INVALID: "WEBHOOK_TIMESTAMP_INVALID",
	WEBHOOK_IP_NOT_ALLOWED: "WEBHOOK_IP_NOT_ALLOWED",
	WEBHOOK_ALREADY_PROCESSED: "WEBHOOK_ALREADY_PROCESSED",

	// Customer errors
	CUSTOMER_NOT_FOUND: "CUSTOMER_NOT_FOUND",
	PORTAL_UNAVAILABLE: "PORTAL_UNAVAILABLE",
} as const;

export type BillingErrorCode = (typeof BillingErrorCode)[keyof typeof BillingErrorCode];

/**
 * Human-readable error messages for each error code.
 */
const errorMessages: Record<BillingErrorCode, string> = {
	[BillingErrorCode.SUBSCRIPTION_NOT_FOUND]: "Subscription not found",
	[BillingErrorCode.SUBSCRIPTION_ALREADY_ACTIVE]: "You already have an active subscription",
	[BillingErrorCode.SUBSCRIPTION_ALREADY_CANCELED]: "Subscription is already canceled",
	[BillingErrorCode.SUBSCRIPTION_ALREADY_PAUSED]: "Subscription is already paused",
	[BillingErrorCode.SUBSCRIPTION_NOT_PAUSED]: "Subscription is not paused",
	[BillingErrorCode.SUBSCRIPTION_NOT_CANCELABLE]: "This subscription cannot be canceled",
	[BillingErrorCode.SUBSCRIPTION_EXPIRED]: "Subscription has expired",

	[BillingErrorCode.PLAN_NOT_FOUND]: "Plan not found",
	[BillingErrorCode.PLAN_NOT_ACTIVE]: "This plan is not available",
	[BillingErrorCode.SAME_PLAN]: "You are already on this plan",
	[BillingErrorCode.DOWNGRADE_NOT_ALLOWED]: "Downgrade is not allowed for this plan",

	[BillingErrorCode.PAYMENT_FAILED]: "Payment failed",
	[BillingErrorCode.PAYMENT_REQUIRED]: "Payment is required to continue",
	[BillingErrorCode.CHECKOUT_FAILED]: "Failed to create checkout session",

	[BillingErrorCode.DAILY_EXERCISE_LIMIT_EXCEEDED]: "Daily exercise limit reached",
	[BillingErrorCode.DAILY_REPETITION_LIMIT_EXCEEDED]: "Daily repetition limit reached",
	[BillingErrorCode.FEATURE_NOT_AVAILABLE]: "This feature is not available on your plan",

	[BillingErrorCode.UPGRADE_REQUIRED]: "Please upgrade your plan to access this feature",
	[BillingErrorCode.PAUSE_NOT_AVAILABLE]: "Subscription pause is only available on premium plans",

	[BillingErrorCode.INVOICE_NOT_FOUND]: "Invoice not found",

	[BillingErrorCode.WEBHOOK_SIGNATURE_INVALID]: "Invalid webhook signature",
	[BillingErrorCode.WEBHOOK_TIMESTAMP_INVALID]: "Webhook event is too old",
	[BillingErrorCode.WEBHOOK_IP_NOT_ALLOWED]: "Webhook IP not allowed",
	[BillingErrorCode.WEBHOOK_ALREADY_PROCESSED]: "Webhook event already processed",

	[BillingErrorCode.CUSTOMER_NOT_FOUND]: "Customer not found",
	[BillingErrorCode.PORTAL_UNAVAILABLE]: "Customer portal is not available",
};

/**
 * Custom error class for billing-related errors.
 * Extends HTTPException for easy integration with Hono's error handling.
 */
export class BillingError extends HTTPException {
	public readonly code: BillingErrorCode;

	constructor(
		code: BillingErrorCode,
		status: 400 | 401 | 402 | 403 | 404 | 409 | 429 = 400,
		customMessage?: string
	) {
		const message = customMessage || errorMessages[code];
		super(status, { message });
		this.code = code;
	}

	/**
	 * Convert to JSON response format.
	 */
	toJSON() {
		return {
			error: this.message,
			code: this.code,
		};
	}
}

/**
 * Factory functions for common billing errors.
 */
export const BillingErrors = {
	subscriptionNotFound: () => new BillingError(BillingErrorCode.SUBSCRIPTION_NOT_FOUND, 404),

	subscriptionAlreadyActive: () =>
		new BillingError(BillingErrorCode.SUBSCRIPTION_ALREADY_ACTIVE, 409),

	subscriptionAlreadyCanceled: () =>
		new BillingError(BillingErrorCode.SUBSCRIPTION_ALREADY_CANCELED, 409),

	subscriptionAlreadyPaused: () =>
		new BillingError(BillingErrorCode.SUBSCRIPTION_ALREADY_PAUSED, 409),

	subscriptionNotPaused: () => new BillingError(BillingErrorCode.SUBSCRIPTION_NOT_PAUSED, 400),

	subscriptionExpired: () => new BillingError(BillingErrorCode.SUBSCRIPTION_EXPIRED, 403),

	planNotFound: () => new BillingError(BillingErrorCode.PLAN_NOT_FOUND, 404),

	planNotActive: () => new BillingError(BillingErrorCode.PLAN_NOT_ACTIVE, 400),

	samePlan: () => new BillingError(BillingErrorCode.SAME_PLAN, 400),

	paymentRequired: () => new BillingError(BillingErrorCode.PAYMENT_REQUIRED, 402),

	checkoutFailed: (message?: string) =>
		new BillingError(BillingErrorCode.CHECKOUT_FAILED, 400, message),

	dailyExerciseLimitExceeded: (limit: number) =>
		new BillingError(
			BillingErrorCode.DAILY_EXERCISE_LIMIT_EXCEEDED,
			429,
			`Daily exercise limit of ${limit} reached. Upgrade for unlimited access.`
		),

	dailyRepetitionLimitExceeded: (limit: number) =>
		new BillingError(
			BillingErrorCode.DAILY_REPETITION_LIMIT_EXCEEDED,
			429,
			`Daily repetition limit of ${limit} reached. Upgrade for unlimited access.`
		),

	featureNotAvailable: (feature: string) =>
		new BillingError(
			BillingErrorCode.FEATURE_NOT_AVAILABLE,
			403,
			`${feature} is not available on your plan`
		),

	upgradeRequired: (requiredPlan: string) =>
		new BillingError(
			BillingErrorCode.UPGRADE_REQUIRED,
			403,
			`Please upgrade to ${requiredPlan} to access this feature`
		),

	pauseNotAvailable: () => new BillingError(BillingErrorCode.PAUSE_NOT_AVAILABLE, 403),

	invoiceNotFound: () => new BillingError(BillingErrorCode.INVOICE_NOT_FOUND, 404),

	webhookSignatureInvalid: () => new BillingError(BillingErrorCode.WEBHOOK_SIGNATURE_INVALID, 401),

	webhookTimestampInvalid: () => new BillingError(BillingErrorCode.WEBHOOK_TIMESTAMP_INVALID, 400),

	webhookIpNotAllowed: () => new BillingError(BillingErrorCode.WEBHOOK_IP_NOT_ALLOWED, 403),

	webhookAlreadyProcessed: () => new BillingError(BillingErrorCode.WEBHOOK_ALREADY_PROCESSED, 409),

	customerNotFound: () => new BillingError(BillingErrorCode.CUSTOMER_NOT_FOUND, 404),

	portalUnavailable: () => new BillingError(BillingErrorCode.PORTAL_UNAVAILABLE, 400),
} as const;

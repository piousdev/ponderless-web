import type { Context } from "hono";
import { db } from "../../db";
import {
	type BillingAuditAction,
	BillingAuditActions,
	billingAuditLog,
} from "../../db/schema/billing-audit-log";
import { logger } from "../logger";

/**
 * Details for audit log entry.
 */
interface AuditDetails {
	planId?: string;
	planSlug?: string;
	subscriptionId?: string;
	invoiceId?: string;
	amount?: number;
	currency?: string;
	reason?: string;
	previousStatus?: string;
	newStatus?: string;
	prorationBehavior?: string;
	[key: string]: unknown;
}

/**
 * Log a billing audit event.
 * Used for compliance, debugging, and dispute resolution.
 *
 * @param action - The audit action type
 * @param userId - The user ID (optional for system events)
 * @param details - Additional event details
 * @param context - Optional Hono context for IP/user agent
 */
export async function logBillingAudit(
	action: BillingAuditAction,
	userId: string | null,
	details: AuditDetails,
	context?: Context
): Promise<void> {
	try {
		// Extract request context if available
		const ipAddress = context
			? context.req.header("x-forwarded-for")?.split(",")[0]?.trim() ||
				context.req.header("x-real-ip") ||
				null
			: null;

		const userAgent = context ? context.req.header("user-agent") || null : null;

		await db.insert(billingAuditLog).values({
			userId: userId,
			action: action,
			details: details,
			ipAddress: ipAddress,
			userAgent: userAgent,
		});
	} catch (error) {
		// Don't let audit failures break the main flow
		logger.error({ err: error }, "Failed to log billing audit");
	}
}

/**
 * Pre-built audit logging functions for common events.
 */
export const billingAudit = {
	/**
	 * Log checkout creation.
	 */
	checkoutCreated: (userId: string, details: AuditDetails, c?: Context) =>
		logBillingAudit(BillingAuditActions.CHECKOUT_CREATED, userId, details, c),

	/**
	 * Log checkout completion.
	 */
	checkoutCompleted: (userId: string, details: AuditDetails, c?: Context) =>
		logBillingAudit(BillingAuditActions.CHECKOUT_COMPLETED, userId, details, c),

	/**
	 * Log subscription creation.
	 */
	subscriptionCreated: (userId: string, details: AuditDetails, c?: Context) =>
		logBillingAudit(BillingAuditActions.SUBSCRIPTION_CREATED, userId, details, c),

	/**
	 * Log subscription activation.
	 */
	subscriptionActivated: (userId: string, details: AuditDetails, c?: Context) =>
		logBillingAudit(BillingAuditActions.SUBSCRIPTION_ACTIVATED, userId, details, c),

	/**
	 * Log subscription cancellation.
	 */
	subscriptionCanceled: (userId: string, details: AuditDetails, c?: Context) =>
		logBillingAudit(BillingAuditActions.SUBSCRIPTION_CANCELED, userId, details, c),

	/**
	 * Log subscription pause.
	 */
	subscriptionPaused: (userId: string, details: AuditDetails, c?: Context) =>
		logBillingAudit(BillingAuditActions.SUBSCRIPTION_PAUSED, userId, details, c),

	/**
	 * Log subscription resume.
	 */
	subscriptionResumed: (userId: string, details: AuditDetails, c?: Context) =>
		logBillingAudit(BillingAuditActions.SUBSCRIPTION_RESUMED, userId, details, c),

	/**
	 * Log subscription expiration.
	 */
	subscriptionExpired: (userId: string | null, details: AuditDetails, c?: Context) =>
		logBillingAudit(BillingAuditActions.SUBSCRIPTION_EXPIRED, userId, details, c),

	/**
	 * Log plan change.
	 */
	planChanged: (userId: string, details: AuditDetails, c?: Context) =>
		logBillingAudit(BillingAuditActions.PLAN_CHANGED, userId, details, c),

	/**
	 * Log successful payment.
	 */
	paymentSucceeded: (userId: string | null, details: AuditDetails, c?: Context) =>
		logBillingAudit(BillingAuditActions.PAYMENT_SUCCEEDED, userId, details, c),

	/**
	 * Log failed payment.
	 */
	paymentFailed: (userId: string | null, details: AuditDetails, c?: Context) =>
		logBillingAudit(BillingAuditActions.PAYMENT_FAILED, userId, details, c),

	/**
	 * Log invoice creation.
	 */
	invoiceCreated: (userId: string | null, details: AuditDetails, c?: Context) =>
		logBillingAudit(BillingAuditActions.INVOICE_CREATED, userId, details, c),

	/**
	 * Log refund creation.
	 */
	refundCreated: (userId: string | null, details: AuditDetails, c?: Context) =>
		logBillingAudit(BillingAuditActions.REFUND_CREATED, userId, details, c),

	/**
	 * Log dispute creation.
	 */
	disputeCreated: (userId: string | null, details: AuditDetails, c?: Context) =>
		logBillingAudit(BillingAuditActions.DISPUTE_CREATED, userId, details, c),

	/**
	 * Log customer portal access.
	 */
	portalAccessed: (userId: string, details: AuditDetails, c?: Context) =>
		logBillingAudit(BillingAuditActions.PORTAL_ACCESSED, userId, details, c),

	/**
	 * Log grace period start.
	 */
	gracePeriodStarted: (userId: string | null, details: AuditDetails, c?: Context) =>
		logBillingAudit(BillingAuditActions.GRACE_PERIOD_STARTED, userId, details, c),

	/**
	 * Log grace period end.
	 */
	gracePeriodEnded: (userId: string | null, details: AuditDetails, c?: Context) =>
		logBillingAudit(BillingAuditActions.GRACE_PERIOD_ENDED, userId, details, c),
};

export { BillingAuditActions };

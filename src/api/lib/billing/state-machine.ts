import type { SubscriptionStatus } from "../validations/billing";

/**
 * Valid subscription state transitions.
 * Key: current state, Value: array of valid next states
 */
const validTransitions: Record<SubscriptionStatus, SubscriptionStatus[]> = {
	trialing: ["active", "canceled", "expired"],
	active: ["past_due", "paused", "canceled", "expired"],
	past_due: ["active", "canceled", "expired"],
	paused: ["active", "canceled", "expired"],
	canceled: ["active"], // Can reactivate a canceled subscription
	expired: [], // Terminal state - no transitions allowed
};

/**
 * Check if a subscription state transition is valid.
 *
 * @param from - Current subscription status
 * @param to - Target subscription status
 * @returns true if the transition is valid
 */
export function isValidTransition(from: SubscriptionStatus, to: SubscriptionStatus): boolean {
	// Same state is always "valid" (no-op)
	if (from === to) return true;

	const allowedNextStates = validTransitions[from];
	return allowedNextStates.includes(to);
}

/**
 * Get all valid next states for a given subscription status.
 *
 * @param current - Current subscription status
 * @returns Array of valid next states
 */
export function getValidNextStates(current: SubscriptionStatus): SubscriptionStatus[] {
	return validTransitions[current] || [];
}

/**
 * Check if a subscription can be canceled.
 *
 * @param status - Current subscription status
 * @returns true if the subscription can be canceled
 */
export function canCancel(status: SubscriptionStatus): boolean {
	return isValidTransition(status, "canceled");
}

/**
 * Check if a subscription can be paused.
 *
 * @param status - Current subscription status
 * @returns true if the subscription can be paused
 */
export function canPause(status: SubscriptionStatus): boolean {
	return isValidTransition(status, "paused");
}

/**
 * Check if a subscription can be resumed (from paused or canceled).
 *
 * @param status - Current subscription status
 * @returns true if the subscription can be resumed
 */
export function canResume(status: SubscriptionStatus): boolean {
	return status === "paused" || status === "canceled";
}

/**
 * Check if a subscription is in an active, usable state.
 * Trialing and active subscriptions can access premium features.
 * Past due subscriptions are in grace period and still have access.
 *
 * @param status - Current subscription status
 * @returns true if the subscription grants access to features
 */
export function isActiveSubscription(status: SubscriptionStatus): boolean {
	return status === "trialing" || status === "active" || status === "past_due";
}

/**
 * Check if a subscription is in a terminal state.
 *
 * @param status - Current subscription status
 * @returns true if the subscription is expired (terminal)
 */
export function isTerminalState(status: SubscriptionStatus): boolean {
	return status === "expired";
}

/**
 * Validate a state transition and throw if invalid.
 *
 * @param from - Current subscription status
 * @param to - Target subscription status
 * @throws Error if the transition is invalid
 */
export function validateTransition(from: SubscriptionStatus, to: SubscriptionStatus): void {
	if (!isValidTransition(from, to)) {
		throw new Error(`Invalid subscription transition: ${from} -> ${to}`);
	}
}

/**
 * Map Creem subscription status to our internal status.
 *
 * @param creemStatus - Status from Creem webhook
 * @returns Internal subscription status
 */
export function mapCreemStatus(
	creemStatus: "active" | "canceled" | "unpaid" | "paused" | "trialing"
): SubscriptionStatus {
	switch (creemStatus) {
		case "active":
			return "active";
		case "canceled":
			return "canceled";
		case "unpaid":
			return "past_due";
		case "paused":
			return "paused";
		case "trialing":
			return "trialing";
		default:
			// Fallback for unknown statuses
			return "active";
	}
}

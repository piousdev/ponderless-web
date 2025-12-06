import { and, eq, gt } from "drizzle-orm";
import type { Context, MiddlewareHandler, Next } from "hono";
import { db } from "../db";
import { plan, subscription } from "../db/schema";
import {
	hasPermission,
	isAdminRole,
	type Permission,
	type UserRole,
} from "../db/schema/admin-permission";
import type { AuthVariables } from "../lib/auth/middleware";

/**
 * Middleware that requires a verified email address.
 * Must be used after requireAuth middleware.
 *
 * @example
 * ```ts
 * app.use('/api/protected/*', requireAuth, requireVerifiedEmail);
 * ```
 */
export const requireVerifiedEmail: MiddlewareHandler<{
	Variables: AuthVariables;
}> = async (c: Context, next: Next) => {
	const user = c.get("user");

	if (!user) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	if (!user.emailVerified) {
		return c.json(
			{
				error: "Email not verified",
				code: "EMAIL_NOT_VERIFIED",
				message: "Please verify your email address to access this resource",
			},
			403
		);
	}

	await next();
};

/**
 * Middleware that requires an active subscription.
 * Must be used after requireAuth middleware.
 *
 * @example
 * ```ts
 * app.use('/api/premium/*', requireAuth, requireSubscription);
 * ```
 */
export const requireSubscription: MiddlewareHandler<{
	Variables: AuthVariables;
}> = async (c: Context, next: Next) => {
	const user = c.get("user");

	if (!user) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	// Check for active subscription
	const activeSubscription = await db
		.select({ id: subscription.id })
		.from(subscription)
		.where(
			and(
				eq(subscription.userId, user.id),
				eq(subscription.status, "active"),
				gt(subscription.currentPeriodEnd, new Date())
			)
		)
		.limit(1);

	if (activeSubscription.length === 0) {
		return c.json(
			{
				error: "Subscription required",
				code: "SUBSCRIPTION_REQUIRED",
				message: "An active subscription is required to access this resource",
			},
			403
		);
	}

	await next();
};

/**
 * Valid plan names in the system.
 */
type PlanName = "free" | "starter" | "pro" | "enterprise";

/**
 * Plan hierarchy for comparison (higher = more features).
 */
const planHierarchy: Record<PlanName, number> = {
	free: 0,
	starter: 1,
	pro: 2,
	enterprise: 3,
};

/**
 * Middleware factory that requires a specific plan or higher.
 * Must be used after requireAuth middleware.
 *
 * @param requiredPlan - The minimum plan required (or higher)
 *
 * @example
 * ```ts
 * // Require at least pro plan
 * app.use('/api/advanced/*', requireAuth, requirePlan('pro'));
 *
 * // Require at least starter plan
 * app.use('/api/features/*', requireAuth, requirePlan('starter'));
 * ```
 */
export function requirePlan(requiredPlan: PlanName): MiddlewareHandler<{
	Variables: AuthVariables;
}> {
	return async (c: Context, next: Next) => {
		const user = c.get("user");

		if (!user) {
			return c.json({ error: "Unauthorized" }, 401);
		}

		// Get user's active subscription with plan info
		const userSubscription = await db
			.select({
				planName: plan.name,
			})
			.from(subscription)
			.innerJoin(plan, eq(subscription.planId, plan.id))
			.where(
				and(
					eq(subscription.userId, user.id),
					eq(subscription.status, "active"),
					gt(subscription.currentPeriodEnd, new Date())
				)
			)
			.limit(1);

		// No subscription = free plan
		const userPlanName = (userSubscription[0]?.planName as PlanName) || "free";
		const userPlanLevel = planHierarchy[userPlanName] ?? 0;
		const requiredPlanLevel = planHierarchy[requiredPlan] ?? 0;

		if (userPlanLevel < requiredPlanLevel) {
			return c.json(
				{
					error: "Insufficient plan",
					code: "PLAN_REQUIRED",
					message: `This feature requires the ${requiredPlan} plan or higher`,
					currentPlan: userPlanName,
					requiredPlan,
				},
				403
			);
		}

		await next();
	};
}

/**
 * Middleware factory that requires one of the specified roles.
 * Must be used after requireAuth middleware.
 *
 * @param allowedRoles - Array of roles that are allowed access
 *
 * @example
 * ```ts
 * // Require super_admin or admin role
 * app.use('/api/admin/*', requireAuth, requireRole(['super_admin', 'admin']));
 *
 * // Require any admin role
 * app.use('/api/admin/*', requireAuth, requireRole(['super_admin', 'admin', 'moderator']));
 * ```
 */
export function requireRole(allowedRoles: UserRole[]): MiddlewareHandler<{
	Variables: AuthVariables;
}> {
	return async (c: Context, next: Next) => {
		const user = c.get("user");

		if (!user) {
			return c.json({ error: "Unauthorized" }, 401);
		}

		const userRole = user.role as UserRole;

		if (!allowedRoles.includes(userRole)) {
			return c.json(
				{
					error: "Forbidden",
					code: "INSUFFICIENT_ROLE",
					message: "You do not have the required role to access this resource",
					requiredRoles: allowedRoles,
				},
				403
			);
		}

		await next();
	};
}

/**
 * Middleware factory that requires a specific permission.
 * Uses the RBAC system defined in admin-permission.ts.
 * Must be used after requireAuth middleware.
 *
 * @param permission - The permission required to access the resource
 *
 * @example
 * ```ts
 * // Require users:read permission
 * app.get('/admin/users', requireAuth, requirePermission('users:read'), handler);
 *
 * // Require users:write permission
 * app.post('/admin/users', requireAuth, requirePermission('users:write'), handler);
 * ```
 */
export function requirePermission(permission: Permission): MiddlewareHandler<{
	Variables: AuthVariables;
}> {
	return async (c: Context, next: Next) => {
		const user = c.get("user");

		if (!user) {
			return c.json({ error: "Unauthorized" }, 401);
		}

		const userRole = user.role as UserRole;

		if (!hasPermission(userRole, permission)) {
			return c.json(
				{
					error: "Forbidden",
					code: "INSUFFICIENT_PERMISSION",
					message: `You do not have the '${permission}' permission required for this resource`,
					requiredPermission: permission,
				},
				403
			);
		}

		await next();
	};
}

/**
 * Middleware that requires any admin role (super_admin, admin, or moderator).
 * Must be used after requireAuth middleware.
 *
 * This is a convenience middleware that checks if the user has any admin-level role.
 * For more granular control, use requireRole() or requirePermission().
 *
 * @example
 * ```ts
 * app.use('/api/admin/*', requireAuth, requireAdmin);
 * ```
 */
export const requireAdmin: MiddlewareHandler<{
	Variables: AuthVariables;
}> = async (c: Context, next: Next) => {
	const user = c.get("user");

	if (!user) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	const userRole = user.role as UserRole;

	if (!isAdminRole(userRole)) {
		return c.json(
			{
				error: "Forbidden",
				code: "ADMIN_REQUIRED",
				message: "Admin access is required for this resource",
			},
			403
		);
	}

	await next();
};

/**
 * Middleware that requires super_admin role specifically.
 * Must be used after requireAuth middleware.
 *
 * Use this for sensitive operations like:
 * - Managing other admin users
 * - System-wide settings
 * - Deleting critical resources
 *
 * @example
 * ```ts
 * app.use('/api/admin/system/*', requireAuth, requireSuperAdmin);
 * ```
 */
export const requireSuperAdmin: MiddlewareHandler<{
	Variables: AuthVariables;
}> = async (c: Context, next: Next) => {
	const user = c.get("user");

	if (!user) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	if (user.role !== "super_admin") {
		return c.json(
			{
				error: "Forbidden",
				code: "SUPER_ADMIN_REQUIRED",
				message: "Super admin access is required for this resource",
			},
			403
		);
	}

	await next();
};

/**
 * Middleware that requires moderator or higher role (moderator, admin, or super_admin).
 * Must be used after requireAuth middleware.
 *
 * @example
 * ```ts
 * app.use('/api/moderation/*', requireAuth, requireModerator);
 * ```
 */
export const requireModerator: MiddlewareHandler<{
	Variables: AuthVariables;
}> = async (c: Context, next: Next) => {
	const user = c.get("user");

	if (!user) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	const userRole = user.role as UserRole;

	if (!isAdminRole(userRole)) {
		return c.json(
			{
				error: "Forbidden",
				code: "MODERATOR_REQUIRED",
				message: "Moderator access is required for this resource",
			},
			403
		);
	}

	await next();
};

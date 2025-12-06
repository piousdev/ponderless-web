import { pgTable, timestamp, uuid } from "drizzle-orm/pg-core";
import { adminPermissionEnum, userRoleEnum } from "./enum";

/**
 * Role permissions table for role-based access control.
 * Maps roles to their allowed permissions.
 * Note: Named "role_permission" to avoid conflict with "admin_permission" enum type.
 */
export const rolePermission = pgTable("role_permission", {
	id: uuid("id").primaryKey().defaultRandom(),
	role: userRoleEnum("role").notNull(),
	permission: adminPermissionEnum("permission").notNull(),
	createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

/**
 * Type definitions for role permissions
 */
export type RolePermission = typeof rolePermission.$inferSelect;
export type NewRolePermission = typeof rolePermission.$inferInsert;

/**
 * Permission type union for type-safe permission checks
 */
export type Permission =
	| "users:read"
	| "users:write"
	| "users:delete"
	| "content:read"
	| "content:write"
	| "content:delete"
	| "feedback:read"
	| "feedback:write"
	| "analytics:read"
	| "system:read"
	| "system:write"
	| "audit:read";

/**
 * User role type union
 */
export type UserRole = "super_admin" | "admin" | "moderator" | "premium" | "user";

/**
 * Admin roles (roles that have access to admin panel)
 */
export type AdminRole = "super_admin" | "admin" | "moderator";

/**
 * Role-permission mapping constants.
 * super_admin has all permissions (wildcard).
 * Other roles have specific permissions.
 */
export const ROLE_PERMISSIONS: Record<AdminRole, readonly Permission[] | "*"> = {
	super_admin: "*", // Full access
	admin: [
		"users:read",
		"users:write",
		"content:read",
		"content:write",
		"content:delete",
		"feedback:read",
		"feedback:write",
		"analytics:read",
		"system:read",
		"audit:read",
	],
	moderator: [
		"users:read",
		"content:read",
		"content:write",
		"feedback:read",
		"feedback:write",
		"analytics:read",
	],
} as const;

/**
 * All available permissions
 */
export const ALL_PERMISSIONS: readonly Permission[] = [
	"users:read",
	"users:write",
	"users:delete",
	"content:read",
	"content:write",
	"content:delete",
	"feedback:read",
	"feedback:write",
	"analytics:read",
	"system:read",
	"system:write",
	"audit:read",
] as const;

/**
 * Check if a role has a specific permission
 */
export function hasPermission(role: UserRole, permission: Permission): boolean {
	// Non-admin roles have no admin permissions
	if (role === "user" || role === "premium") {
		return false;
	}

	const adminRole = role as AdminRole;
	const rolePermissions = ROLE_PERMISSIONS[adminRole];

	// super_admin has wildcard access
	if (rolePermissions === "*") {
		return true;
	}

	return rolePermissions.includes(permission);
}

/**
 * Get all permissions for a role
 */
export function getPermissionsForRole(role: UserRole): readonly Permission[] {
	// Non-admin roles have no admin permissions
	if (role === "user" || role === "premium") {
		return [];
	}

	const adminRole = role as AdminRole;
	const rolePermissions = ROLE_PERMISSIONS[adminRole];

	// super_admin has all permissions
	if (rolePermissions === "*") {
		return ALL_PERMISSIONS;
	}

	return rolePermissions;
}

/**
 * Check if a role is an admin role (has access to admin panel)
 */
export function isAdminRole(role: UserRole): role is AdminRole {
	return role === "super_admin" || role === "admin" || role === "moderator";
}

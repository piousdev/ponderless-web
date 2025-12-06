/**
 * Admin Users Management Types
 *
 * Type definitions for user management components and API responses.
 */

// ============================================================================
// User Types
// ============================================================================

export type UserRole = "super_admin" | "admin" | "moderator" | "premium" | "user";

export type UserStatus = "active" | "banned";

export interface User {
	readonly id: string;
	readonly email: string;
	readonly emailVerified: boolean;
	readonly name: string | null;
	readonly image: string | null;
	readonly role: UserRole;
	readonly banned: boolean;
	readonly banReason: string | null;
	readonly banExpires: string | null;
	readonly createdAt: string;
	readonly updatedAt: string;
}

export interface UserWithStats extends User {
	readonly twoFactorEnabled: boolean;
	readonly subscription: UserSubscription | null;
	readonly streak: UserStreak | null;
	readonly stats: UserStats;
}

export interface UserSubscription {
	readonly id: string;
	readonly planId: string;
	readonly status: string;
	readonly currentPeriodEnd: string;
}

export interface UserStreak {
	readonly currentStreak: number;
	readonly longestStreak: number;
	readonly lastCompletedDate: string | null;
}

export interface UserStats {
	readonly totalAttempts: number;
	readonly completedAttempts: number;
	readonly averageScore: number | null;
	readonly totalPointsEarned: number;
	readonly lastActivityAt: string | null;
}

// ============================================================================
// Session Types
// ============================================================================

export interface UserSession {
	readonly id: string;
	readonly ipAddress: string;
	readonly userAgent: string;
	readonly createdAt: string;
	readonly expiresAt: string;
}

// ============================================================================
// Activity Types
// ============================================================================

export interface UserActivityItem {
	readonly id: string;
	readonly type: string;
	readonly description: string;
	readonly metadata: Record<string, unknown>;
	readonly createdAt: string;
}

// ============================================================================
// API Response Types
// ============================================================================

export interface UsersListResponse {
	readonly success: boolean;
	readonly data: readonly User[];
	readonly pagination: {
		readonly hasMore: boolean;
		readonly total: number;
		readonly page: number;
		readonly totalPages: number;
	};
}

export interface UserDetailResponse {
	readonly success: boolean;
	readonly data: UserWithStats;
}

export interface UserSessionsResponse {
	readonly success: boolean;
	readonly data: readonly UserSession[];
}

export interface UserActivityResponse {
	readonly success: boolean;
	readonly data: readonly UserActivityItem[];
	readonly pagination: {
		readonly hasMore: boolean;
		readonly page: number;
		readonly limit: number;
	};
}

// ============================================================================
// Filter Types
// ============================================================================

export interface UserFilters {
	readonly search?: string;
	readonly role?: UserRole;
	readonly status?: UserStatus;
	readonly emailVerified?: boolean;
}

// ============================================================================
// Mutation Types
// ============================================================================

export interface UpdateUserData {
	readonly name?: string;
	readonly email?: string;
	readonly emailVerified?: boolean;
}

export interface ChangeRoleData {
	readonly role: UserRole;
	readonly reason: string;
}

export interface BanUserData {
	readonly reason: string;
	readonly permanent?: boolean;
	readonly confirmationToken?: string;
}

export interface BatchActionData {
	readonly action: "ban" | "unban" | "role_change";
	readonly userIds: readonly string[];
	readonly data?: {
		readonly role?: UserRole;
		readonly reason?: string;
	};
}

// ============================================================================
// Component Props Types
// ============================================================================

export interface UsersContentProps {
	readonly user: {
		readonly id: string;
		readonly email: string;
		readonly name: string | null;
		readonly role: UserRole;
	};
}

export interface UsersListProps {
	readonly onUserSelect?: (user: User) => void;
}

export interface UserDetailProps {
	readonly userId: string;
	readonly currentUserRole: UserRole;
}

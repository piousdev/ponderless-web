/**
 * UserProfile Component Types
 */

import type { UserRole, UserWithStats } from "../../users.types";

export interface UserProfileProps {
	readonly user: UserWithStats;
	readonly currentUserRole: UserRole;
	readonly onEdit?: () => void;
	readonly onRoleChange?: () => void;
	readonly onBan?: () => void;
	readonly onUnban?: () => void;
}

export interface UserProfileActionsProps {
	readonly user: UserWithStats;
	readonly currentUserRole: UserRole;
	readonly onEdit?: () => void;
	readonly onRoleChange?: () => void;
	readonly onBan?: () => void;
	readonly onUnban?: () => void;
}

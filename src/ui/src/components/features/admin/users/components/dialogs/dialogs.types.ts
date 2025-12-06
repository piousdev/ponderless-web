/**
 * User Dialog Types
 */

import type { UserRole, UserWithStats } from "../../users.types";

export interface UserEditDialogProps {
	readonly user: UserWithStats;
	readonly open: boolean;
	readonly onOpenChange: (open: boolean) => void;
	readonly onSuccess?: () => void;
}

export interface RoleChangeDialogProps {
	readonly user: UserWithStats;
	readonly currentUserRole: UserRole;
	readonly open: boolean;
	readonly onOpenChange: (open: boolean) => void;
	readonly onSuccess?: () => void;
}

export interface BanUserDialogProps {
	readonly user: UserWithStats;
	readonly open: boolean;
	readonly onOpenChange: (open: boolean) => void;
	readonly onSuccess?: () => void;
}

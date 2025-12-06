/**
 * Admin Users Management Module
 *
 * Public exports for user management components.
 */

// Sub-components
export {
	BanUserDialog,
	RoleChangeDialog,
	UserActivity,
	UserEditDialog,
	UserProfile,
	UserSessions,
	UsersList,
} from "./components";
// Hooks
export {
	useBanUser,
	useBatchAction,
	useChangeUserRole,
	useConfirmBanUser,
	useExportUsers,
	usersQueryKeys,
	useTerminateSession,
	useUnbanUser,
	useUpdateUser,
	useUser,
	useUserActivity,
	useUserSessions,
	useUsers,
} from "./hooks";
export { UserDetailContent } from "./user-detail-content";

// Types
export type {
	User,
	UserDetailProps,
	UserFilters,
	UserRole,
	UserStatus,
	UsersContentProps,
	UsersListProps,
	UserWithStats,
} from "./users.types";
// Main content components
export { UsersContent } from "./users-content";

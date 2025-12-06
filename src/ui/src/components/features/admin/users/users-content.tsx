/**
 * UsersContent - Main users management page content
 *
 * Displays the user list with filters, pagination, and bulk actions.
 * Wraps content in QueryProvider for React Query support.
 */

import { useCallback } from "react";
import { AdminPageHeader } from "@/components/features/admin";
import { QueryProvider } from "@/lib/query";
import { UsersList } from "./components";
import type { User, UsersContentProps } from "./users.types";

/**
 * UsersContent component - Main page content for user management
 *
 * @example
 * ```tsx
 * <UsersContent user={currentUser} />
 * ```
 */
export function UsersContent({ user: _user }: UsersContentProps) {
	const handleUserSelect = useCallback((selectedUser: User) => {
		// Navigate to user detail page
		window.location.href = `/admin/users/${selectedUser.id}`;
	}, []);

	return (
		<QueryProvider>
			<div className="space-y-6">
				<AdminPageHeader
					title="User Management"
					description="View and manage user accounts, roles, and permissions."
					testId="users-header"
				/>

				<UsersList onUserSelect={handleUserSelect} />
			</div>
		</QueryProvider>
	);
}

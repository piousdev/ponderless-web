/**
 * UsersList Component Types
 */

import type { User, UserFilters, UserRole } from "../../users.types";

export interface UsersListProps {
	readonly onUserSelect?: (user: User) => void;
}

export interface UsersListState {
	readonly filters: UserFilters;
	readonly search: string;
	readonly page: number;
	readonly limit: number;
	readonly sortBy: string;
	readonly sortOrder: "asc" | "desc";
	readonly selectedIds: readonly string[];
}

export interface UserRowData extends User {
	readonly id: string;
}

export interface RoleOption {
	readonly value: UserRole | "";
	readonly label: string;
}

export interface StatusOption {
	readonly value: "active" | "banned" | "";
	readonly label: string;
}

export interface EmailVerifiedOption {
	readonly value: "" | "true" | "false";
	readonly label: string;
}

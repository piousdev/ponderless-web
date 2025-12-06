import type { User } from "better-auth";

/**
 * Profile form values
 */
export interface ProfileFormValues {
	readonly name: string;
}

/**
 * Profile form props
 */
export interface ProfileFormProps {
	/** Current authenticated user */
	readonly user: User;
	/** Callback when profile is updated successfully */
	readonly onSuccess?: () => void;
}

/**
 * Avatar props
 */
export interface ProfileAvatarProps {
	/** User avatar image URL */
	readonly image?: string | null;
	/** User name for initials fallback */
	readonly name: string;
	/** Avatar size in pixels */
	readonly size?: number;
	/** Additional class names */
	readonly className?: string;
}

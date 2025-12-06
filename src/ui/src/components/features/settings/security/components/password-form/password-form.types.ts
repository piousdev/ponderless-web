/**
 * Password form mode
 * - "set": For OAuth-only users who don't have a password yet
 * - "change": For users who already have a password
 */
export type PasswordFormMode = "set" | "change";

/**
 * Password form values for changing password (requires current password)
 */
export interface ChangePasswordFormValues {
	readonly currentPassword: string;
	readonly newPassword: string;
	readonly confirmPassword: string;
}

/**
 * Password form values for setting password (no current password needed)
 */
export interface SetPasswordFormValues {
	readonly newPassword: string;
	readonly confirmPassword: string;
}

/**
 * Combined password form values (for backward compatibility)
 */
export interface PasswordFormValues {
	readonly currentPassword: string;
	readonly newPassword: string;
	readonly confirmPassword: string;
}

/**
 * Password form props
 */
export interface PasswordFormProps {
	/**
	 * Whether the user already has a password set.
	 * - true: Shows "Change Password" form with current password field
	 * - false: Shows "Set Password" form without current password field
	 * - undefined: Shows loading state or defaults to "change" mode
	 */
	readonly hasPassword?: boolean;
	/** Callback when password is changed/set successfully */
	readonly onSuccess?: () => void;
}

/**
 * Password strength level
 */
export type PasswordStrength = "weak" | "fair" | "good" | "strong";

/**
 * Password strength indicator props
 */
export interface PasswordStrengthIndicatorProps {
	/** Password to analyze */
	readonly password: string;
}

/**
 * Reset password form values
 */
export interface ResetPasswordFormValues {
	readonly password: string;
	readonly confirmPassword: string;
}

/**
 * Reset password form props
 */
export interface ResetPasswordFormProps {
	/** Reset token from email link */
	readonly token: string;
	/** Callback when password reset is successful */
	readonly onSuccess?: () => void;
	/** Callback when password reset fails */
	readonly onError?: (error: Error) => void;
	/** Redirect URL after successful reset */
	readonly redirectTo?: string;
}

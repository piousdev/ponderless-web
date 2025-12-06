/**
 * Forgot password form values
 */
export interface ForgotPasswordFormValues {
	readonly email: string;
}

/**
 * Forgot password form props
 */
export interface ForgotPasswordFormProps {
	/** Callback when request is successful */
	readonly onSuccess?: () => void;
	/** Callback when request fails */
	readonly onError?: (error: Error) => void;
	/** Show login link */
	readonly showLoginLink?: boolean;
}

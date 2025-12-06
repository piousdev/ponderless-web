import type { AuthResponse } from "../types";

/**
 * Login form values
 */
export interface LoginFormValues {
	readonly email: string;
	readonly password: string;
	readonly rememberMe?: boolean;
}

/**
 * Login form props
 */
export interface LoginFormProps {
	/** Callback when login is successful */
	readonly onSuccess?: (response: AuthResponse) => void;
	/** Callback when login fails */
	readonly onError?: (error: Error) => void;
	/** Redirect URL after successful login */
	readonly redirectTo?: string;
	/** Show remember me checkbox */
	readonly showRememberMe?: boolean;
	/** Show forgot password link */
	readonly showForgotPassword?: boolean;
	/** Show register link */
	readonly showRegisterLink?: boolean;
	/** Show social login buttons (Google, Apple) */
	readonly showSocialLogin?: boolean;
}

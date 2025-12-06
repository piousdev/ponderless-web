import type { AuthResponse } from "../types";

/**
 * Register form values
 */
export interface RegisterFormValues {
	readonly name: string;
	readonly email: string;
	readonly password: string;
	readonly confirmPassword: string;
	readonly acceptTerms?: boolean;
}

/**
 * Register form props
 */
export interface RegisterFormProps {
	/** Callback when registration is successful */
	readonly onSuccess?: (response: AuthResponse) => void;
	/** Callback when registration fails */
	readonly onError?: (error: Error) => void;
	/** Redirect URL after successful registration */
	readonly redirectTo?: string;
	/** Show login link */
	readonly showLoginLink?: boolean;
	/** Show social login buttons (Google, Apple) */
	readonly showSocialLogin?: boolean;
	/** Show terms and privacy checkbox */
	readonly showTermsCheckbox?: boolean;
	/** URL to terms of service page */
	readonly termsUrl?: string;
	/** URL to privacy policy page */
	readonly privacyUrl?: string;
}

/**
 * Delete account form values
 */
export interface DeleteAccountFormValues {
	readonly email: string;
	readonly password: string;
}

/**
 * Delete account props
 */
export interface DeleteAccountProps {
	/** User's email for confirmation */
	readonly userEmail: string;
	/** Callback when account is deleted */
	readonly onDeleted?: () => void;
}

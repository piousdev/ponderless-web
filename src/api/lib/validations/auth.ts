import { z } from "zod";

// ============================================================================
// Common Schemas
// ============================================================================

/**
 * Email validation schema with normalization
 */
export const EmailSchema = z
	.email("Invalid email address")
	.min(5, "Email is too short")
	.max(255, "Email is too long")
	.toLowerCase()
	.trim();

/**
 * Password validation schema with security requirements
 */
export const PasswordSchema = z
	.string()
	.min(8, "Password must be at least 8 characters")
	.max(128, "Password must be at most 128 characters");

/**
 * Strong password with additional requirements
 */
export const StrongPasswordSchema = PasswordSchema.refine(
	(password) => {
		const hasUpperCase = /[A-Z]/.test(password);
		const hasLowerCase = /[a-z]/.test(password);
		const hasNumber = /[0-9]/.test(password);
		return hasUpperCase && hasLowerCase && hasNumber;
	},
	{
		message:
			"Password must contain at least one uppercase letter, one lowercase letter, and one number",
	}
);

/**
 * Name validation schema
 */
export const NameSchema = z.string().min(1, "Name is required").max(255, "Name is too long").trim();

/**
 * UUID validation schema
 */
export const UUIDSchema = z.string().uuid("Invalid ID format");

/**
 * Token validation schema (for verification tokens, etc.)
 */
export const TokenSchema = z.string().min(1, "Token is required");

// ============================================================================
// 2.1 Core Authentication Schemas
// ============================================================================

/**
 * POST /auth/register - User registration
 */
export const RegisterSchema = z.object({
	email: EmailSchema,
	password: PasswordSchema,
	name: NameSchema,
});

export type RegisterInput = z.infer<typeof RegisterSchema>;

/**
 * POST /auth/login - User login
 */
export const LoginSchema = z.object({
	email: EmailSchema,
	password: z.string().min(1, "Password is required"),
	twoFactorCode: z.string().length(6, "2FA code must be 6 digits").optional(),
	trustDevice: z.boolean().optional().default(false),
});

export type LoginInput = z.infer<typeof LoginSchema>;

// ============================================================================
// 2.2 Email Verification Schemas
// ============================================================================

/**
 * POST /auth/email/send-verification - Send verification email
 */
export const SendVerificationSchema = z.object({
	email: EmailSchema,
	callbackURL: z.string().url("Invalid callback URL").optional(),
});

export type SendVerificationInput = z.infer<typeof SendVerificationSchema>;

/**
 * POST /auth/email/verify - Verify email with token
 */
export const VerifyEmailSchema = z.object({
	token: TokenSchema,
});

export type VerifyEmailInput = z.infer<typeof VerifyEmailSchema>;

// ============================================================================
// 2.3 Password Management Schemas
// ============================================================================

/**
 * POST /auth/password/forgot - Request password reset
 */
export const ForgotPasswordSchema = z.object({
	email: EmailSchema,
	redirectTo: z.string().url("Invalid redirect URL").optional(),
});

export type ForgotPasswordInput = z.infer<typeof ForgotPasswordSchema>;

/**
 * POST /auth/password/reset - Reset password with token
 */
export const ResetPasswordSchema = z.object({
	token: TokenSchema,
	newPassword: PasswordSchema,
});

export type ResetPasswordInput = z.infer<typeof ResetPasswordSchema>;

/**
 * POST /auth/password/change - Change password (authenticated)
 */
export const ChangePasswordSchema = z
	.object({
		currentPassword: z.string().min(1, "Current password is required"),
		newPassword: PasswordSchema,
		revokeOtherSessions: z.boolean().optional().default(true),
	})
	.refine((data) => data.currentPassword !== data.newPassword, {
		message: "New password must be different from current password",
		path: ["newPassword"],
	});

export type ChangePasswordInput = z.infer<typeof ChangePasswordSchema>;

// ============================================================================
// 2.4 Session Management Schemas
// ============================================================================

/**
 * DELETE /auth/sessions/:id - Revoke specific session
 */
export const RevokeSessionSchema = z.object({
	sessionId: UUIDSchema,
});

export type RevokeSessionInput = z.infer<typeof RevokeSessionSchema>;

// ============================================================================
// 2.5 Two-Factor Authentication Schemas
// ============================================================================

/**
 * POST /auth/2fa/setup - Enable 2FA (requires password verification)
 */
export const TwoFactorSetupSchema = z.object({
	password: z.string().min(1, "Password is required for 2FA setup"),
	issuer: z.string().optional(),
});

export type TwoFactorSetupInput = z.infer<typeof TwoFactorSetupSchema>;

/**
 * POST /auth/2fa/verify-setup - Verify 2FA setup with TOTP code
 */
export const TwoFactorVerifySetupSchema = z.object({
	code: z.string().length(6, "Code must be 6 digits"),
});

export type TwoFactorVerifySetupInput = z.infer<typeof TwoFactorVerifySetupSchema>;

/**
 * POST /auth/2fa/disable - Disable 2FA
 */
export const TwoFactorDisableSchema = z.object({
	code: z.string().length(6, "Code must be 6 digits"),
	password: z.string().min(1, "Password is required"),
});

export type TwoFactorDisableInput = z.infer<typeof TwoFactorDisableSchema>;

/**
 * POST /auth/2fa/verify - Verify 2FA on login
 */
export const TwoFactorVerifySchema = z.object({
	code: z.string().length(6, "Code must be 6 digits"),
	trustDevice: z.boolean().optional().default(false),
});

export type TwoFactorVerifyInput = z.infer<typeof TwoFactorVerifySchema>;

/**
 * POST /auth/2fa/backup-codes - Generate new backup codes
 */
export const GenerateBackupCodesSchema = z.object({
	password: z.string().min(1, "Password is required"),
});

export type GenerateBackupCodesInput = z.infer<typeof GenerateBackupCodesSchema>;

/**
 * POST /auth/2fa/backup-codes/use - Use a backup code
 */
export const UseBackupCodeSchema = z.object({
	code: z.string().min(1, "Backup code is required"),
	trustDevice: z.boolean().optional().default(false),
});

export type UseBackupCodeInput = z.infer<typeof UseBackupCodeSchema>;

// ============================================================================
// 2.6 OAuth Schemas
// ============================================================================

/**
 * OAuth provider enum
 */
export const OAuthProviderSchema = z.enum(["google", "apple"]);

export type OAuthProvider = z.infer<typeof OAuthProviderSchema>;

/**
 * POST /auth/oauth/link - Link OAuth account to existing user
 */
export const LinkOAuthSchema = z.object({
	provider: OAuthProviderSchema,
	callbackURL: z.string().url("Invalid callback URL").optional(),
});

export type LinkOAuthInput = z.infer<typeof LinkOAuthSchema>;

/**
 * DELETE /auth/oauth/:provider - Unlink OAuth provider
 */
export const UnlinkOAuthSchema = z.object({
	provider: OAuthProviderSchema,
});

export type UnlinkOAuthInput = z.infer<typeof UnlinkOAuthSchema>;

// ============================================================================
// 2.8 Account Security Schemas
// ============================================================================

/**
 * Query params for activity/security endpoints
 */
export const SecurityQuerySchema = z.object({
	page: z.coerce.number().int().positive().optional().default(1),
	limit: z.coerce.number().int().positive().max(100).optional().default(20),
});

export type SecurityQueryInput = z.infer<typeof SecurityQuerySchema>;

/**
 * DELETE /auth/security/devices/:id - Revoke trusted device
 */
export const RevokeDeviceSchema = z.object({
	deviceId: UUIDSchema,
});

export type RevokeDeviceInput = z.infer<typeof RevokeDeviceSchema>;

// ============================================================================
// 2.9 Account Management Schemas
// ============================================================================

/**
 * PATCH /auth/profile - Update user profile
 */
export const UpdateProfileSchema = z.object({
	name: NameSchema.optional(),
	image: z.string().url("Invalid image URL").nullable().optional(),
});

export type UpdateProfileInput = z.infer<typeof UpdateProfileSchema>;

/**
 * DELETE /auth/account - Delete account
 */
export const DeleteAccountSchema = z.object({
	password: z.string().min(1, "Password is required for account deletion"),
	confirmation: z.literal("DELETE"),
});

export type DeleteAccountInput = z.infer<typeof DeleteAccountSchema>;

/**
 * POST /auth/account/export - Request GDPR data export
 */
export const ExportDataSchema = z.object({
	format: z.enum(["json", "csv"]).optional().default("json"),
});

export type ExportDataInput = z.infer<typeof ExportDataSchema>;

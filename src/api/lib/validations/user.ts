import { z } from "zod";
import { EmailSchema, NameSchema, UUIDSchema } from "./auth";

// ============================================================================
// 3.1 User Profile Schemas
// ============================================================================

/**
 * PATCH /users/me - Update basic user info
 */
export const UpdateUserSchema = z.object({
	name: NameSchema.optional(),
	image: z.string().url("Invalid image URL").nullable().optional(),
});

export type UpdateUserInput = z.infer<typeof UpdateUserSchema>;

/**
 * PATCH /users/me/email - Change email address
 */
export const ChangeEmailSchema = z.object({
	newEmail: EmailSchema,
	callbackURL: z.string().url("Invalid callback URL").optional(),
});

export type ChangeEmailInput = z.infer<typeof ChangeEmailSchema>;

// ============================================================================
// 3.2 Profile Extended Schemas
// ============================================================================

/**
 * Timezone validation (IANA timezone format)
 */
export const TimezoneSchema = z
	.string()
	.min(1)
	.max(50)
	.refine(
		(tz) => {
			try {
				Intl.DateTimeFormat(undefined, { timeZone: tz });
				return true;
			} catch {
				return false;
			}
		},
		{ message: "Invalid timezone" }
	);

/**
 * Locale validation (BCP 47 format)
 */
export const LocaleSchema = z
	.string()
	.min(2)
	.max(10)
	.regex(/^[a-z]{2}(-[A-Z]{2})?$/, "Invalid locale format (e.g., en, en-US)");

/**
 * Country code validation (ISO 3166-1 alpha-2)
 */
export const CountryCodeSchema = z
	.string()
	.length(2)
	.regex(/^[A-Z]{2}$/, "Invalid country code (e.g., US, NL, BE)");

/**
 * PATCH /users/me/profile - Update extended profile
 */
export const UpdateProfileExtendedSchema = z.object({
	timezone: TimezoneSchema.optional(),
	locale: LocaleSchema.optional(),
	country: CountryCodeSchema.nullable().optional(),
});

export type UpdateProfileExtendedInput = z.infer<typeof UpdateProfileExtendedSchema>;

/**
 * Onboarding data schema
 */
export const OnboardingDataSchema = z.object({
	goals: z.array(z.string()).optional(),
	experienceLevel: z.string().optional(),
	learningStyle: z.string().optional(),
	availableTime: z.number().int().positive().optional(),
});

export type OnboardingData = z.infer<typeof OnboardingDataSchema>;

/**
 * PATCH /users/me/profile/onboarding - Update onboarding progress
 */
export const UpdateOnboardingSchema = z.object({
	step: z.number().int().min(0).max(10).optional(),
	data: OnboardingDataSchema.optional(),
});

export type UpdateOnboardingInput = z.infer<typeof UpdateOnboardingSchema>;

// ============================================================================
// 3.3 Notification Preferences Schemas
// ============================================================================

/**
 * Time validation (HH:MM format)
 */
export const TimeSchema = z
	.string()
	.regex(/^([01]\d|2[0-3]):([0-5]\d)$/, "Invalid time format (HH:MM)");

/**
 * PATCH /users/me/notifications - Update notification settings
 */
export const UpdateNotificationPreferencesSchema = z.object({
	dailyReminderEnabled: z.boolean().optional(),
	dailyReminderTime: TimeSchema.optional(),
	weekendRemindersEnabled: z.boolean().optional(),
	emailNotificationsEnabled: z.boolean().optional(),
	pushNotificationsEnabled: z.boolean().optional(),
});

export type UpdateNotificationPreferencesInput = z.infer<
	typeof UpdateNotificationPreferencesSchema
>;

/**
 * POST /users/me/notifications/test - Send test notification
 */
export const TestNotificationSchema = z.object({
	channel: z.enum(["email", "push", "in_app"]),
});

export type TestNotificationInput = z.infer<typeof TestNotificationSchema>;

// ============================================================================
// 3.4 Learning Preferences Schemas
// ============================================================================

/**
 * Difficulty level enum
 */
export const DifficultyLevelSchema = z.enum(["easy", "medium", "hard", "adaptive"]);

export type DifficultyLevel = z.infer<typeof DifficultyLevelSchema>;

/**
 * PATCH /users/me/learning - Update learning preferences
 */
export const UpdateLearningPreferencesSchema = z.object({
	preferredDifficulty: DifficultyLevelSchema.optional(),
	dailyGoalMinutes: z.number().int().min(1).max(120).optional(),
	focusModules: z.array(z.string().uuid()).optional(),
});

export type UpdateLearningPreferencesInput = z.infer<typeof UpdateLearningPreferencesSchema>;

// ============================================================================
// 3.5 GDPR Compliance Schemas
// ============================================================================

/**
 * Consent type enum
 */
export const ConsentTypeSchema = z.enum(["terms", "privacy", "marketing", "analytics"]);

export type ConsentType = z.infer<typeof ConsentTypeSchema>;

/**
 * POST /users/me/consents - Grant consent
 */
export const GrantConsentSchema = z.object({
	type: ConsentTypeSchema,
	version: z.string().min(1).max(20),
});

export type GrantConsentInput = z.infer<typeof GrantConsentSchema>;

/**
 * POST /users/me/data-export - Request data export
 */
export const RequestDataExportSchema = z.object({
	format: z.enum(["json", "csv"]).optional().default("json"),
});

export type RequestDataExportInput = z.infer<typeof RequestDataExportSchema>;

/**
 * POST /users/me/data-deletion - Request account deletion
 */
export const RequestDataDeletionSchema = z.object({
	reason: z.string().max(1000).optional(),
	callbackURL: z.string().url("Invalid callback URL").optional(),
});

export type RequestDataDeletionInput = z.infer<typeof RequestDataDeletionSchema>;

// ============================================================================
// 3.6 Session Management Schemas
// ============================================================================

/**
 * DELETE /users/me/sessions/:id - Revoke specific session
 */
export const RevokeSessionByIdSchema = z.object({
	sessionId: UUIDSchema,
});

export type RevokeSessionByIdInput = z.infer<typeof RevokeSessionByIdSchema>;

// ============================================================================
// 3.7 Activity Log Schemas
// ============================================================================

/**
 * GET /users/me/activity - Query activity log
 */
export const ActivityQuerySchema = z.object({
	page: z.coerce.number().int().positive().optional().default(1),
	limit: z.coerce.number().int().positive().max(100).optional().default(20),
	action: z.string().optional(),
});

export type ActivityQueryInput = z.infer<typeof ActivityQuerySchema>;

// ============================================================================
// 3.8 Security Schemas
// ============================================================================

/**
 * POST /users/me/security/password-check - Verify password
 */
export const PasswordCheckSchema = z.object({
	password: z.string().min(1, "Password is required"),
});

export type PasswordCheckInput = z.infer<typeof PasswordCheckSchema>;

/**
 * POST /users/me/security/set-password - Set password for OAuth-only users
 */
export const SetPasswordSchema = z
	.object({
		newPassword: z
			.string()
			.min(14, "Password must be at least 14 characters")
			.max(128, "Password must be at most 128 characters")
			.regex(/[a-z]/, "Password must contain at least one lowercase letter")
			.regex(/[A-Z]/, "Password must contain at least one uppercase letter")
			.regex(/[0-9]/, "Password must contain at least one number"),
		confirmPassword: z.string().min(1, "Please confirm your password"),
	})
	.refine((data) => data.newPassword === data.confirmPassword, {
		message: "Passwords don't match",
		path: ["confirmPassword"],
	});

export type SetPasswordInput = z.infer<typeof SetPasswordSchema>;

// ============================================================================
// 3.9 Avatar Schemas
// ============================================================================

/**
 * Avatar upload constraints
 */
export const AvatarUploadSchema = z.object({
	contentType: z.enum(["image/jpeg", "image/png", "image/webp", "image/gif"]),
	size: z
		.number()
		.int()
		.positive()
		.max(5 * 1024 * 1024, "Max file size is 5MB"),
});

export type AvatarUploadInput = z.infer<typeof AvatarUploadSchema>;

// ============================================================================
// 3.10 API Key Schemas
// ============================================================================

/**
 * API key scope enum
 */
export const ApiKeyScopeSchema = z.enum(["read", "write", "admin"]);

export type ApiKeyScope = z.infer<typeof ApiKeyScopeSchema>;

/**
 * POST /users/me/api-keys - Create new API key
 */
export const CreateApiKeySchema = z.object({
	name: z.string().min(1, "Name is required").max(100, "Name is too long").trim(),
	scopes: z.array(ApiKeyScopeSchema).min(1, "At least one scope is required"),
	expiresInDays: z.number().int().positive().max(365).optional(),
});

export type CreateApiKeyInput = z.infer<typeof CreateApiKeySchema>;

/**
 * DELETE /users/me/api-keys/:id - Revoke API key
 */
export const RevokeApiKeySchema = z.object({
	keyId: UUIDSchema,
});

export type RevokeApiKeyInput = z.infer<typeof RevokeApiKeySchema>;

// ============================================================================
// Common Query Schemas
// ============================================================================

/**
 * Pagination query parameters
 */
export const PaginationQuerySchema = z.object({
	page: z.coerce.number().int().positive().optional().default(1),
	limit: z.coerce.number().int().positive().max(100).optional().default(20),
});

export type PaginationQueryInput = z.infer<typeof PaginationQuerySchema>;

/**
 * UUID path parameter
 */
export const IdParamSchema = z.object({
	id: UUIDSchema,
});

export type IdParamInput = z.infer<typeof IdParamSchema>;

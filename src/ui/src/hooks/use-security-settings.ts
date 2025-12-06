import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api";

/**
 * Security settings response from API
 */
export interface SecuritySettings {
	readonly twoFactorEnabled: boolean;
	readonly backupCodesRemaining: number;
	readonly hasPassword: boolean;
	readonly linkedProviders: readonly string[];
	readonly activeSessionsCount: number;
	readonly emailVerified: boolean;
}

/**
 * API response wrapper
 */
interface SecuritySettingsResponse {
	readonly security: SecuritySettings;
}

/**
 * Set password input
 */
export interface SetPasswordInput {
	readonly newPassword: string;
	readonly confirmPassword: string;
}

/**
 * Set password response
 */
interface SetPasswordResponse {
	readonly success: boolean;
	readonly message: string;
}

/**
 * Query keys for security settings
 */
export const securitySettingsQueryKey = {
	all: ["securitySettings"] as const,
	details: ["securitySettings", "details"] as const,
} as const;

/**
 * Options for useSecuritySettings hook
 */
export interface UseSecuritySettingsOptions {
	readonly enabled?: boolean;
}

/**
 * Hook to fetch user security settings
 *
 * @example
 * ```tsx
 * const { data, isLoading, error } = useSecuritySettings();
 *
 * if (data) {
 *   console.log('Has password:', data.hasPassword);
 *   console.log('2FA enabled:', data.twoFactorEnabled);
 * }
 * ```
 */
export function useSecuritySettings(options?: UseSecuritySettingsOptions) {
	return useQuery({
		queryKey: securitySettingsQueryKey.details,
		queryFn: async () => {
			const response = await apiClient.get<SecuritySettingsResponse>("/users/me/security");
			return response.security;
		},
		staleTime: 60 * 1000, // 1 minute
		gcTime: 5 * 60 * 1000, // 5 minutes
		enabled: options?.enabled ?? true,
	});
}

/**
 * Hook to set password for OAuth-only users
 *
 * @example
 * ```tsx
 * const setPassword = useSetPassword();
 *
 * const handleSetPassword = async (password: string) => {
 *   await setPassword.mutateAsync({
 *     newPassword: password,
 *     confirmPassword: password,
 *   });
 * };
 * ```
 */
export function useSetPassword() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: (input: SetPasswordInput) =>
			apiClient.post<SetPasswordResponse>("/users/me/security/set-password", input),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: securitySettingsQueryKey.all });
		},
	});
}

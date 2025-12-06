import { afterEach, beforeEach, describe, expect, it, spyOn } from "bun:test";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import * as apiModule from "@/lib/api";
import {
	type SecuritySettings,
	useSecuritySettings,
	useSetPassword,
} from "./use-security-settings";

const mockSecuritySettings: SecuritySettings = {
	twoFactorEnabled: false,
	backupCodesRemaining: 0,
	hasPassword: true,
	linkedProviders: ["credential"],
	activeSessionsCount: 2,
	emailVerified: true,
};

function createWrapper() {
	const queryClient = new QueryClient({
		defaultOptions: {
			queries: {
				retry: false,
			},
		},
	});
	return ({ children }: { children: ReactNode }) =>
		QueryClientProvider({ client: queryClient, children });
}

describe("useSecuritySettings", () => {
	let apiClientSpy: ReturnType<typeof spyOn>;

	beforeEach(() => {
		apiClientSpy = spyOn(apiModule.apiClient, "get").mockResolvedValue({
			security: mockSecuritySettings,
		});
	});

	afterEach(() => {
		apiClientSpy.mockRestore();
	});

	it("fetches security settings", async () => {
		const { result } = renderHook(() => useSecuritySettings(), {
			wrapper: createWrapper(),
		});

		await waitFor(() => {
			expect(result.current.isSuccess).toBe(true);
		});

		expect(result.current.data).toEqual(mockSecuritySettings);
		expect(apiClientSpy).toHaveBeenCalledWith("/users/me/security");
	});

	it("returns hasPassword correctly", async () => {
		const { result } = renderHook(() => useSecuritySettings(), {
			wrapper: createWrapper(),
		});

		await waitFor(() => {
			expect(result.current.isSuccess).toBe(true);
		});

		expect(result.current.data?.hasPassword).toBe(true);
	});

	it("handles OAuth-only user (no password)", async () => {
		apiClientSpy.mockResolvedValue({
			security: {
				...mockSecuritySettings,
				hasPassword: false,
				linkedProviders: ["google"],
			},
		});

		const { result } = renderHook(() => useSecuritySettings(), {
			wrapper: createWrapper(),
		});

		await waitFor(() => {
			expect(result.current.isSuccess).toBe(true);
		});

		expect(result.current.data?.hasPassword).toBe(false);
		expect(result.current.data?.linkedProviders).toContain("google");
	});

	it("respects enabled option", async () => {
		const { result } = renderHook(() => useSecuritySettings({ enabled: false }), {
			wrapper: createWrapper(),
		});

		// Should not fetch
		expect(result.current.isLoading).toBe(false);
		expect(result.current.isFetching).toBe(false);
		expect(apiClientSpy).not.toHaveBeenCalled();
	});

	it("handles error state", async () => {
		apiClientSpy.mockRejectedValue(new Error("Failed to fetch"));

		const { result } = renderHook(() => useSecuritySettings(), {
			wrapper: createWrapper(),
		});

		await waitFor(() => {
			expect(result.current.isError).toBe(true);
		});

		expect(result.current.error).toBeDefined();
	});
});

describe("useSetPassword", () => {
	let apiClientSpy: ReturnType<typeof spyOn>;

	beforeEach(() => {
		apiClientSpy = spyOn(apiModule.apiClient, "post").mockResolvedValue({
			success: true,
			message: "Password set successfully",
		});
	});

	afterEach(() => {
		apiClientSpy.mockRestore();
	});

	it("calls set-password endpoint with correct data", async () => {
		const { result } = renderHook(() => useSetPassword(), {
			wrapper: createWrapper(),
		});

		await result.current.mutateAsync({
			newPassword: "NewPassword123!",
			confirmPassword: "NewPassword123!",
		});

		expect(apiClientSpy).toHaveBeenCalledWith("/users/me/security/set-password", {
			newPassword: "NewPassword123!",
			confirmPassword: "NewPassword123!",
		});
	});

	it("handles success response", async () => {
		const { result } = renderHook(() => useSetPassword(), {
			wrapper: createWrapper(),
		});

		const response = await result.current.mutateAsync({
			newPassword: "NewPassword123!",
			confirmPassword: "NewPassword123!",
		});

		expect(response.success).toBe(true);
	});

	it("handles error response", async () => {
		apiClientSpy.mockRejectedValue(new Error("Password already set"));

		const { result } = renderHook(() => useSetPassword(), {
			wrapper: createWrapper(),
		});

		await expect(
			result.current.mutateAsync({
				newPassword: "NewPassword123!",
				confirmPassword: "NewPassword123!",
			})
		).rejects.toThrow("Password already set");
	});
});

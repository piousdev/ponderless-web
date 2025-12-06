import { afterEach, beforeEach, describe, expect, it, spyOn } from "bun:test";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import type { ProfileResponse } from "@/lib/api";
import * as apiModule from "@/lib/api";
import {
	ONBOARDING_STEPS,
	TOTAL_ONBOARDING_STEPS,
	useCompleteOnboarding,
	useOnboarding,
	useUpdateOnboarding,
} from "./use-onboarding";

const mockProfileResponse: ProfileResponse = {
	success: true,
	profile: {
		id: "profile-123",
		userId: "user-123",
		timezone: "Europe/Brussels",
		locale: "en",
		country: null,
		onboardingStep: 1,
		onboardingData: {
			goals: ["module-1", "module-2"],
		},
		onboardingCompletedAt: null,
		dailyReminderEnabled: true,
		dailyReminderTime: "09:00",
		weekendRemindersEnabled: true,
		emailNotificationsEnabled: true,
		pushNotificationsEnabled: true,
		preferredDifficulty: "adaptive",
		dailyGoalMinutes: 10,
		focusModules: [],
	},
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

describe("useOnboarding", () => {
	let apiClientSpy: ReturnType<typeof spyOn>;

	beforeEach(() => {
		apiClientSpy = spyOn(apiModule.apiClient, "get").mockResolvedValue(mockProfileResponse);
	});

	afterEach(() => {
		apiClientSpy.mockRestore();
	});

	it("fetches onboarding status from profile", async () => {
		const { result } = renderHook(() => useOnboarding(), {
			wrapper: createWrapper(),
		});

		await waitFor(() => {
			expect(result.current.isSuccess).toBe(true);
		});

		expect(result.current.data).toEqual({
			currentStep: 1,
			isCompleted: false,
			completedAt: null,
			data: { goals: ["module-1", "module-2"] },
			progress: 25, // 1/4 * 100
		});
		expect(apiClientSpy).toHaveBeenCalledWith("/users/me/profile");
	});

	it("returns completed status when onboardingCompletedAt is set", async () => {
		apiClientSpy.mockResolvedValue({
			...mockProfileResponse,
			profile: {
				...mockProfileResponse.profile,
				onboardingCompletedAt: "2024-01-15T10:00:00Z",
			},
		});

		const { result } = renderHook(() => useOnboarding(), {
			wrapper: createWrapper(),
		});

		await waitFor(() => {
			expect(result.current.isSuccess).toBe(true);
		});

		expect(result.current.data?.isCompleted).toBe(true);
		expect(result.current.data?.completedAt).toBe("2024-01-15T10:00:00Z");
	});

	it("calculates progress correctly", async () => {
		apiClientSpy.mockResolvedValue({
			...mockProfileResponse,
			profile: {
				...mockProfileResponse.profile,
				onboardingStep: 2,
			},
		});

		const { result } = renderHook(() => useOnboarding(), {
			wrapper: createWrapper(),
		});

		await waitFor(() => {
			expect(result.current.isSuccess).toBe(true);
		});

		expect(result.current.data?.progress).toBe(50); // 2/4 * 100
	});

	it("caps progress at 100%", async () => {
		apiClientSpy.mockResolvedValue({
			...mockProfileResponse,
			profile: {
				...mockProfileResponse.profile,
				onboardingStep: 10, // Higher than total steps
			},
		});

		const { result } = renderHook(() => useOnboarding(), {
			wrapper: createWrapper(),
		});

		await waitFor(() => {
			expect(result.current.isSuccess).toBe(true);
		});

		expect(result.current.data?.progress).toBe(100);
	});

	it("respects enabled option", async () => {
		const { result } = renderHook(() => useOnboarding({ enabled: false }), {
			wrapper: createWrapper(),
		});

		expect(result.current.isLoading).toBe(false);
		expect(result.current.isFetching).toBe(false);
		expect(apiClientSpy).not.toHaveBeenCalled();
	});

	it("handles error state", async () => {
		apiClientSpy.mockRejectedValue(new Error("Failed to fetch"));

		const { result } = renderHook(() => useOnboarding(), {
			wrapper: createWrapper(),
		});

		await waitFor(() => {
			expect(result.current.isError).toBe(true);
		});

		expect(result.current.error).toBeDefined();
	});
});

describe("useUpdateOnboarding", () => {
	let apiClientPatchSpy: ReturnType<typeof spyOn>;
	let apiClientGetSpy: ReturnType<typeof spyOn>;

	beforeEach(() => {
		apiClientPatchSpy = spyOn(apiModule.apiClient, "patch").mockResolvedValue({
			success: true,
			onboarding: {
				onboardingStep: 2,
				onboardingData: { goals: ["module-1"] },
				onboardingCompletedAt: null,
			},
		});
		apiClientGetSpy = spyOn(apiModule.apiClient, "get").mockResolvedValue(mockProfileResponse);
	});

	afterEach(() => {
		apiClientPatchSpy.mockRestore();
		apiClientGetSpy.mockRestore();
	});

	it("calls update endpoint with correct data", async () => {
		const { result } = renderHook(() => useUpdateOnboarding(), {
			wrapper: createWrapper(),
		});

		await result.current.mutateAsync({
			step: 2,
			data: { goals: ["module-1"] },
		});

		expect(apiClientPatchSpy).toHaveBeenCalledWith("/users/me/profile/onboarding", {
			step: 2,
			data: { goals: ["module-1"] },
		});
	});

	it("can update only step", async () => {
		const { result } = renderHook(() => useUpdateOnboarding(), {
			wrapper: createWrapper(),
		});

		await result.current.mutateAsync({ step: 3 });

		expect(apiClientPatchSpy).toHaveBeenCalledWith("/users/me/profile/onboarding", {
			step: 3,
		});
	});

	it("can update only data", async () => {
		const { result } = renderHook(() => useUpdateOnboarding(), {
			wrapper: createWrapper(),
		});

		await result.current.mutateAsync({
			data: { learningStyle: "visual" },
		});

		expect(apiClientPatchSpy).toHaveBeenCalledWith("/users/me/profile/onboarding", {
			data: { learningStyle: "visual" },
		});
	});

	it("handles error response", async () => {
		apiClientPatchSpy.mockRejectedValue(new Error("Update failed"));

		const { result } = renderHook(() => useUpdateOnboarding(), {
			wrapper: createWrapper(),
		});

		await expect(result.current.mutateAsync({ step: 2 })).rejects.toThrow("Update failed");
	});
});

describe("useCompleteOnboarding", () => {
	let apiClientPostSpy: ReturnType<typeof spyOn>;
	let apiClientGetSpy: ReturnType<typeof spyOn>;

	beforeEach(() => {
		apiClientPostSpy = spyOn(apiModule.apiClient, "post").mockResolvedValue({
			success: true,
			message: "Onboarding completed",
			completedAt: "2024-01-15T10:00:00Z",
		});
		apiClientGetSpy = spyOn(apiModule.apiClient, "get").mockResolvedValue(mockProfileResponse);
	});

	afterEach(() => {
		apiClientPostSpy.mockRestore();
		apiClientGetSpy.mockRestore();
	});

	it("calls complete endpoint", async () => {
		const { result } = renderHook(() => useCompleteOnboarding(), {
			wrapper: createWrapper(),
		});

		await result.current.mutateAsync();

		expect(apiClientPostSpy).toHaveBeenCalledWith("/users/me/profile/onboarding/complete");
	});

	it("returns completion timestamp", async () => {
		const { result } = renderHook(() => useCompleteOnboarding(), {
			wrapper: createWrapper(),
		});

		const response = await result.current.mutateAsync();

		expect(response.success).toBe(true);
		expect(response.completedAt).toBe("2024-01-15T10:00:00Z");
	});

	it("handles already completed case", async () => {
		apiClientPostSpy.mockResolvedValue({
			success: true,
			message: "Onboarding already completed",
			completedAt: "2024-01-10T10:00:00Z",
		});

		const { result } = renderHook(() => useCompleteOnboarding(), {
			wrapper: createWrapper(),
		});

		const response = await result.current.mutateAsync();

		expect(response.message).toBe("Onboarding already completed");
	});

	it("handles error response", async () => {
		apiClientPostSpy.mockRejectedValue(new Error("Server error"));

		const { result } = renderHook(() => useCompleteOnboarding(), {
			wrapper: createWrapper(),
		});

		await expect(result.current.mutateAsync()).rejects.toThrow("Server error");
	});
});

describe("ONBOARDING_STEPS", () => {
	it("has correct number of steps", () => {
		expect(ONBOARDING_STEPS.length).toBe(4);
		expect(TOTAL_ONBOARDING_STEPS).toBe(4);
	});

	it("has correct step order", () => {
		expect(ONBOARDING_STEPS[0].id).toBe("welcome");
		expect(ONBOARDING_STEPS[1].id).toBe("goals");
		expect(ONBOARDING_STEPS[2].id).toBe("preferences");
		expect(ONBOARDING_STEPS[3].id).toBe("assessment");
	});

	it("each step has required fields", () => {
		for (const step of ONBOARDING_STEPS) {
			expect(step.id).toBeDefined();
			expect(step.title).toBeDefined();
			expect(step.description).toBeDefined();
		}
	});
});

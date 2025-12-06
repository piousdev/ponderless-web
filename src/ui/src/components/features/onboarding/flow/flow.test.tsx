import { afterEach, describe, expect, it, mock, spyOn } from "bun:test";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { User } from "better-auth";
import type { Module } from "@/lib/api";
import { OnboardingFlow } from "./flow";

// Mock the hooks module
const mockMutateAsync = mock(() => Promise.resolve({}));
const mockUpdateOnboarding = {
	mutateAsync: mockMutateAsync,
	isPending: false,
};
const mockCompleteOnboarding = {
	mutateAsync: mockMutateAsync,
	isPending: false,
};

// We need to mock the hooks
import * as hooks from "@/hooks";

spyOn(hooks, "useUpdateOnboarding").mockReturnValue(mockUpdateOnboarding as never);
spyOn(hooks, "useCompleteOnboarding").mockReturnValue(mockCompleteOnboarding as never);

afterEach(() => {
	cleanup();
	mockMutateAsync.mockClear();
});

const mockUser: User = {
	id: "user-1",
	email: "test@example.com",
	name: "Test User",
	createdAt: new Date(),
	updatedAt: new Date(),
	emailVerified: true,
};

const mockModules: readonly Module[] = [
	{
		id: "module-1",
		name: "Memory",
		slug: "memory",
		description: "Train your memory",
		shortDescription: "Memory training",
		icon: "brain",
		color: "#3B82F6",
		pipelinePhase: "generation",
		estimatedDurationMinutes: 5,
		totalExercises: 20,
		displayOrder: 1,
		active: true,
	},
];

function createWrapper() {
	const queryClient = new QueryClient({
		defaultOptions: {
			queries: { retry: false },
			mutations: { retry: false },
		},
	});
	return ({ children }: { children: React.ReactNode }) => (
		<QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
	);
}

describe("OnboardingFlow", () => {
	it("renders the welcome section by default", () => {
		render(<OnboardingFlow user={mockUser} modules={mockModules} />, {
			wrapper: createWrapper(),
		});

		// Check for welcome content
		expect(screen.getByRole("heading", { name: /Welcome.*Test/ })).toBeDefined();
	});

	it("shows progress bar", () => {
		render(<OnboardingFlow user={mockUser} modules={mockModules} />, {
			wrapper: createWrapper(),
		});

		expect(screen.getByRole("progressbar")).toBeDefined();
	});

	it("can navigate to second section", async () => {
		const user = userEvent.setup();
		render(<OnboardingFlow user={mockUser} modules={mockModules} />, {
			wrapper: createWrapper(),
		});

		// Click continue on welcome step
		await user.click(screen.getByRole("button", { name: /Let.*get.*started/i }));

		await waitFor(() => {
			// Check for goals section content
			expect(screen.getByRole("button", { name: /Memory/ })).toBeDefined();
		});
	});

	it("allows going back to previous section", async () => {
		const user = userEvent.setup();
		render(
			<OnboardingFlow
				user={mockUser}
				modules={mockModules}
				initialPosition={{ sectionIndex: 1, questionIndex: 0 }}
			/>,
			{ wrapper: createWrapper() }
		);

		// Should be on goals section
		expect(screen.getByRole("button", { name: /Memory/ })).toBeDefined();

		// Click back
		await user.click(screen.getByRole("button", { name: /Back/ }));

		// Should be back on welcome section
		await waitFor(() => {
			expect(screen.getByRole("heading", { name: /Welcome.*Test/ })).toBeDefined();
		});
	});

	it("starts at specified initial position", () => {
		render(
			<OnboardingFlow
				user={mockUser}
				modules={mockModules}
				initialPosition={{ sectionIndex: 2, questionIndex: 0 }}
			/>,
			{ wrapper: createWrapper() }
		);

		// Check for preferences content
		expect(screen.getByText("Daily time commitment")).toBeDefined();
	});

	it("renders goals section with modules", async () => {
		const user = userEvent.setup();
		render(<OnboardingFlow user={mockUser} modules={mockModules} />, {
			wrapper: createWrapper(),
		});

		// Navigate to goals section
		await user.click(screen.getByRole("button", { name: /Let.*get.*started/i }));

		await waitFor(() => {
			expect(screen.getByRole("button", { name: /Memory/ })).toBeDefined();
		});
	});

	it("renders daily time question in preferences section", async () => {
		render(
			<OnboardingFlow
				user={mockUser}
				modules={mockModules}
				initialPosition={{ sectionIndex: 2, questionIndex: 0 }}
			/>,
			{ wrapper: createWrapper() }
		);

		expect(screen.getByText("Daily time commitment")).toBeDefined();
	});

	it("renders difficulty question in preferences section", async () => {
		render(
			<OnboardingFlow
				user={mockUser}
				modules={mockModules}
				initialPosition={{ sectionIndex: 2, questionIndex: 1 }}
			/>,
			{ wrapper: createWrapper() }
		);

		expect(screen.getByText("Preferred difficulty")).toBeDefined();
	});

	it("renders learning style question in preferences section", async () => {
		render(
			<OnboardingFlow
				user={mockUser}
				modules={mockModules}
				initialPosition={{ sectionIndex: 2, questionIndex: 2 }}
			/>,
			{ wrapper: createWrapper() }
		);

		expect(screen.getByText("Learning style")).toBeDefined();
	});

	it("renders learning pace question in preferences section", async () => {
		render(
			<OnboardingFlow
				user={mockUser}
				modules={mockModules}
				initialPosition={{ sectionIndex: 2, questionIndex: 3 }}
			/>,
			{ wrapper: createWrapper() }
		);

		expect(screen.getByText("Learning pace")).toBeDefined();
	});

	it("renders assessment section", async () => {
		render(
			<OnboardingFlow
				user={mockUser}
				modules={mockModules}
				initialPosition={{ sectionIndex: 3, questionIndex: 0 }}
			/>,
			{ wrapper: createWrapper() }
		);

		expect(screen.getByText("One last step (optional)")).toBeDefined();
	});

	it("calls onComplete when finishing onboarding", async () => {
		const user = userEvent.setup();
		const onComplete = mock(() => {});

		render(
			<OnboardingFlow
				user={mockUser}
				modules={mockModules}
				initialPosition={{ sectionIndex: 3, questionIndex: 0 }}
				existingData={{ assessmentCompletedAt: "2024-01-01T00:00:00Z" }}
				onComplete={onComplete}
			/>,
			{ wrapper: createWrapper() }
		);

		// On assessment section with completed assessment
		await user.click(screen.getByRole("button", { name: "Complete setup" }));

		await waitFor(() => {
			expect(onComplete).toHaveBeenCalledTimes(1);
		});
	});

	it("preserves existing data across sections", () => {
		render(
			<OnboardingFlow
				user={mockUser}
				modules={mockModules}
				initialPosition={{ sectionIndex: 2, questionIndex: 0 }}
				existingData={{
					goals: ["module-1"],
					availableTime: 15,
				}}
			/>,
			{ wrapper: createWrapper() }
		);

		// Should show the 15 min option as selected (has border-primary class)
		const buttons = screen.getAllByRole("button");
		const selectedButton = buttons.find(
			(btn) => btn.textContent?.includes("15 min") && btn.className.includes("border-primary")
		);
		expect(selectedButton).toBeDefined();
	});
});

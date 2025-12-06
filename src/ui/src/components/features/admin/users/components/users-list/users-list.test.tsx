import { afterEach, beforeEach, describe, expect, it, mock, spyOn } from "bun:test";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as hooks from "../../hooks";
import type { User, UsersListResponse } from "../../users.types";
import { UsersList } from "./users-list";

afterEach(() => {
	cleanup();
});

// Mock sonner toast
mock.module("sonner", () => ({
	toast: {
		success: mock(() => {}),
		error: mock(() => {}),
	},
}));

const mockUsers: readonly User[] = [
	{
		id: "user-1",
		email: "admin@example.com",
		emailVerified: true,
		name: "Admin User",
		image: null,
		role: "admin",
		banned: false,
		banReason: null,
		banExpires: null,
		createdAt: "2024-01-01T00:00:00Z",
		updatedAt: "2024-01-01T00:00:00Z",
	},
	{
		id: "user-2",
		email: "john@example.com",
		emailVerified: true,
		name: "John Doe",
		image: null,
		role: "user",
		banned: false,
		banReason: null,
		banExpires: null,
		createdAt: "2024-02-01T00:00:00Z",
		updatedAt: "2024-02-01T00:00:00Z",
	},
	{
		id: "user-3",
		email: "banned@example.com",
		emailVerified: false,
		name: "Banned User",
		image: null,
		role: "user",
		banned: true,
		banReason: "Violated terms of service",
		banExpires: null,
		createdAt: "2024-03-01T00:00:00Z",
		updatedAt: "2024-03-01T00:00:00Z",
	},
];

const mockUsersResponse: UsersListResponse = {
	success: true,
	data: mockUsers,
	pagination: {
		hasMore: false,
		total: 3,
		page: 1,
		totalPages: 1,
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
	return ({ children }: { children: React.ReactNode }) => (
		<QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
	);
}

describe("UsersList", () => {
	let useUsersSpy: ReturnType<typeof spyOn>;
	let useExportUsersSpy: ReturnType<typeof spyOn>;
	let useBatchActionSpy: ReturnType<typeof spyOn>;
	let useUnbanUserSpy: ReturnType<typeof spyOn>;

	beforeEach(() => {
		useUsersSpy = spyOn(hooks, "useUsers").mockReturnValue({
			data: mockUsersResponse,
			isLoading: false,
			error: null,
		} as unknown as ReturnType<typeof hooks.useUsers>);

		useExportUsersSpy = spyOn(hooks, "useExportUsers").mockReturnValue({
			mutate: mock(() => {}),
			isPending: false,
		} as unknown as ReturnType<typeof hooks.useExportUsers>);

		useBatchActionSpy = spyOn(hooks, "useBatchAction").mockReturnValue({
			mutate: mock(() => {}),
			isPending: false,
		} as unknown as ReturnType<typeof hooks.useBatchAction>);

		useUnbanUserSpy = spyOn(hooks, "useUnbanUser").mockReturnValue({
			mutate: mock(() => {}),
			isPending: false,
		} as unknown as ReturnType<typeof hooks.useUnbanUser>);
	});

	afterEach(() => {
		useUsersSpy.mockRestore();
		useExportUsersSpy.mockRestore();
		useBatchActionSpy.mockRestore();
		useUnbanUserSpy.mockRestore();
	});

	it("renders user list", () => {
		render(<UsersList />, { wrapper: createWrapper() });

		expect(screen.getByText("Admin User")).toBeDefined();
		expect(screen.getByText("John Doe")).toBeDefined();
		expect(screen.getByText("Banned User")).toBeDefined();
	});

	it("shows user emails", () => {
		render(<UsersList />, { wrapper: createWrapper() });

		expect(screen.getByText("admin@example.com")).toBeDefined();
		expect(screen.getByText("john@example.com")).toBeDefined();
	});

	it("shows role badges", () => {
		render(<UsersList />, { wrapper: createWrapper() });

		expect(screen.getByText("Admin")).toBeDefined();
		expect(screen.getAllByText("User").length).toBeGreaterThan(0);
	});

	it("shows banned status badge", () => {
		render(<UsersList />, { wrapper: createWrapper() });

		expect(screen.getByText("Banned")).toBeDefined();
	});

	it("shows active status badges", () => {
		render(<UsersList />, { wrapper: createWrapper() });

		expect(screen.getAllByText("Active").length).toBe(2);
	});

	it("shows verified email badges", () => {
		render(<UsersList />, { wrapper: createWrapper() });

		expect(screen.getAllByText("Verified").length).toBe(2);
		expect(screen.getByText("Pending")).toBeDefined();
	});

	it("shows export button", () => {
		render(<UsersList />, { wrapper: createWrapper() });

		expect(screen.getByRole("button", { name: /export/i })).toBeDefined();
	});

	it("shows search input", () => {
		render(<UsersList />, { wrapper: createWrapper() });

		expect(screen.getByPlaceholderText(/search by name or email/i)).toBeDefined();
	});

	it("shows filter dropdowns", () => {
		render(<UsersList />, { wrapper: createWrapper() });

		expect(screen.getByRole("combobox", { name: /role/i })).toBeDefined();
		expect(screen.getByRole("combobox", { name: /status/i })).toBeDefined();
	});

	it("shows loading state", () => {
		useUsersSpy.mockReturnValue({
			data: undefined,
			isLoading: true,
			error: null,
		} as unknown as ReturnType<typeof hooks.useUsers>);

		render(<UsersList />, { wrapper: createWrapper() });

		// Should show skeleton loaders
		const skeletons = document.querySelectorAll(".animate-pulse");
		expect(skeletons.length).toBeGreaterThan(0);
	});

	it("shows empty state when no users", () => {
		useUsersSpy.mockReturnValue({
			data: { ...mockUsersResponse, data: [] },
			isLoading: false,
			error: null,
		} as unknown as ReturnType<typeof hooks.useUsers>);

		render(<UsersList />, { wrapper: createWrapper() });

		expect(screen.getByText(/no users found/i)).toBeDefined();
	});

	it("calls onUserSelect when row is clicked", async () => {
		const user = userEvent.setup();
		const onUserSelect = mock(() => {});

		render(<UsersList onUserSelect={onUserSelect} />, { wrapper: createWrapper() });

		const row = screen.getByText("Admin User").closest("tr");
		if (row) {
			await user.click(row);
		}

		await waitFor(() => {
			expect(onUserSelect).toHaveBeenCalledWith(mockUsers[0]);
		});
	});

	it("calls export mutation when export button is clicked", async () => {
		const user = userEvent.setup();
		const mutateMock = mock(() => {});
		useExportUsersSpy.mockReturnValue({
			mutate: mutateMock,
			isPending: false,
		} as unknown as ReturnType<typeof hooks.useExportUsers>);

		render(<UsersList />, { wrapper: createWrapper() });

		const exportButton = screen.getByRole("button", { name: /export/i });
		await user.click(exportButton);

		await waitFor(() => {
			expect(mutateMock).toHaveBeenCalled();
		});
	});

	it("shows checkboxes for row selection", () => {
		render(<UsersList />, { wrapper: createWrapper() });

		const checkboxes = screen.getAllByRole("checkbox");
		// Should have header checkbox + one per row
		expect(checkboxes.length).toBe(4);
	});

	it("shows bulk action bar when rows are selected", async () => {
		const user = userEvent.setup();
		render(<UsersList />, { wrapper: createWrapper() });

		// Click first row checkbox
		const checkboxes = screen.getAllByRole("checkbox");
		const firstRowCheckbox = checkboxes[1]; // First data row checkbox
		if (!firstRowCheckbox) throw new Error("First row checkbox not found");
		await user.click(firstRowCheckbox);

		await waitFor(() => {
			expect(screen.getByText(/1 item selected/i)).toBeDefined();
		});
	});

	it("shows bulk actions when rows are selected", async () => {
		const user = userEvent.setup();
		render(<UsersList />, { wrapper: createWrapper() });

		// Select a row
		const checkboxes = screen.getAllByRole("checkbox");
		const firstRowCheckbox = checkboxes[1];
		if (!firstRowCheckbox) throw new Error("First row checkbox not found");
		await user.click(firstRowCheckbox);

		await waitFor(() => {
			// There may be multiple buttons with "Ban Selected" text in the DOM
			const banButtons = screen.getAllByRole("button", { name: /ban selected/i });
			expect(banButtons.length).toBeGreaterThan(0);
			const unbanButtons = screen.getAllByRole("button", { name: /unban selected/i });
			expect(unbanButtons.length).toBeGreaterThan(0);
		});
	});

	it("has accessible table structure", () => {
		render(<UsersList />, { wrapper: createWrapper() });

		expect(screen.getByRole("table")).toBeDefined();
		expect(screen.getAllByRole("columnheader").length).toBeGreaterThan(0);
		expect(screen.getAllByRole("row").length).toBeGreaterThan(1); // Header + data rows
	});
});

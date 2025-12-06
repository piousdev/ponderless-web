import { afterEach, beforeEach, describe, expect, it, mock } from "bun:test";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ExportData } from "./export-data";

afterEach(() => {
	cleanup();
});

// Create controllable promises for the mock
interface ExportResponse {
	success: boolean;
	message: string;
	request: {
		id: string;
		status: string;
		format: string;
		requestedAt: string;
		downloadUrl?: string;
	};
}

let resolveExport: (value: ExportResponse) => void;
let mockPostFn: ReturnType<typeof mock<() => Promise<ExportResponse>>>;
let mockGetFn: ReturnType<
	typeof mock<() => Promise<{ request: { status: string; downloadUrl?: string } }>>
>;

beforeEach(() => {
	// Reset the mock for each test
	mockPostFn = mock(
		() =>
			new Promise((resolve) => {
				resolveExport = resolve;
			})
	);
	mockGetFn = mock(() =>
		Promise.resolve({
			request: { status: "completed", downloadUrl: "https://example.com/export.json" },
		})
	);
});

// Mock the API client - needs to be hoisted
mock.module("@/lib/api", () => ({
	apiClient: {
		get post() {
			return mockPostFn;
		},
		get get() {
			return mockGetFn;
		},
	},
}));

// Mock sonner toast
mock.module("sonner", () => ({
	toast: {
		success: mock(() => {}),
		error: mock(() => {}),
		info: mock(() => {}),
	},
}));

describe("ExportData", () => {
	it("renders export description", () => {
		render(<ExportData />);

		expect(screen.getByText(/request a copy of your data/i)).toBeDefined();
	});

	it("renders export button", () => {
		render(<ExportData />);

		expect(screen.getByRole("button", { name: /request data export/i })).toBeDefined();
	});

	it("lists data that will be exported", () => {
		render(<ExportData />);

		expect(screen.getByText(/profile information/i)).toBeDefined();
		expect(screen.getByText(/learning progress/i)).toBeDefined();
		expect(screen.getByText(/exercise history/i)).toBeDefined();
		expect(screen.getByText(/achievements/i)).toBeDefined();
	});

	it("shows processing state when export is requested", async () => {
		const user = userEvent.setup();
		render(<ExportData />);

		const exportButton = screen.getByRole("button", { name: /request data export/i });
		// Click without awaiting the promise resolution
		user.click(exportButton);

		await waitFor(() => {
			expect(screen.getByText(/preparing export/i)).toBeDefined();
		});
	});

	it("disables button while processing", async () => {
		const user = userEvent.setup();
		render(<ExportData />);

		const exportButton = screen.getByRole("button", { name: /request data export/i });
		user.click(exportButton);

		await waitFor(() => {
			const processingButton = screen.getByRole("button", { name: /preparing export/i });
			expect(processingButton.hasAttribute("disabled")).toBe(true);
		});
	});

	it("shows download button when ready", async () => {
		const user = userEvent.setup();
		render(<ExportData />);

		const exportButton = screen.getByRole("button", { name: /request data export/i });
		await user.click(exportButton);

		// Resolve the promise with completed status and downloadUrl
		resolveExport({
			success: true,
			message: "Export ready for download",
			request: {
				id: "export-123",
				status: "completed",
				format: "json",
				requestedAt: new Date().toISOString(),
				downloadUrl: "https://example.com/export.json",
			},
		});

		await waitFor(
			() => {
				expect(screen.getByRole("button", { name: /download/i })).toBeDefined();
			},
			{ timeout: 3000 }
		);
	});

	it("calls onExportRequest when export is requested", async () => {
		const user = userEvent.setup();
		const onExportRequest = mock(() => {});

		render(<ExportData onExportRequest={onExportRequest} />);

		const exportButton = screen.getByRole("button", { name: /request data export/i });
		await user.click(exportButton);

		expect(onExportRequest).toHaveBeenCalled();
	});

	it("renders processing time note", () => {
		render(<ExportData />);

		expect(screen.getByText(/processing may take/i)).toBeDefined();
	});

	it("renders download icon in button", () => {
		render(<ExportData />);

		const button = screen.getByRole("button", { name: /request data export/i });
		expect(button.querySelector("svg")).toBeDefined();
	});
});

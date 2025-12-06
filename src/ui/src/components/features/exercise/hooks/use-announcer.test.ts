import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import { act, renderHook } from "@testing-library/react";
import { useAnnouncer } from "./use-announcer";

// ============================================================================
// Test Setup
// ============================================================================

beforeEach(() => {
	// Clean up any existing announcer container
	const existing = document.getElementById("sr-announcer");
	if (existing) {
		existing.remove();
	}
});

afterEach(() => {
	// Clean up announcer container after each test
	const container = document.getElementById("sr-announcer");
	if (container) {
		container.remove();
	}
});

// ============================================================================
// Tests
// ============================================================================

describe("useAnnouncer", () => {
	describe("live region creation", () => {
		it("creates a live region element on mount", () => {
			renderHook(() => useAnnouncer());

			const container = document.getElementById("sr-announcer");
			expect(container).toBeDefined();
			expect(container).not.toBeNull();
		});

		it("sets aria-live to polite by default", () => {
			renderHook(() => useAnnouncer());

			const container = document.getElementById("sr-announcer");
			expect(container?.getAttribute("aria-live")).toBe("polite");
		});

		it("sets aria-live to assertive when specified", () => {
			renderHook(() => useAnnouncer({ politeness: "assertive" }));

			const container = document.getElementById("sr-announcer");
			expect(container?.getAttribute("aria-live")).toBe("assertive");
		});

		it("sets aria-atomic to true", () => {
			renderHook(() => useAnnouncer());

			const container = document.getElementById("sr-announcer");
			expect(container?.getAttribute("aria-atomic")).toBe("true");
		});

		it("sets role to status", () => {
			renderHook(() => useAnnouncer());

			const container = document.getElementById("sr-announcer");
			expect(container?.getAttribute("role")).toBe("status");
		});

		it("makes the container visually hidden", () => {
			renderHook(() => useAnnouncer());

			const container = document.getElementById("sr-announcer");
			expect(container?.style.position).toBe("absolute");
			expect(container?.style.width).toBe("1px");
			expect(container?.style.height).toBe("1px");
			expect(container?.style.overflow).toBe("hidden");
		});

		it("reuses existing container if one exists", () => {
			// First hook creates the container
			renderHook(() => useAnnouncer());
			const firstContainer = document.getElementById("sr-announcer");

			// Second hook should reuse it
			renderHook(() => useAnnouncer());
			const containers = document.querySelectorAll("#sr-announcer");

			expect(containers.length).toBe(1);
			expect(document.getElementById("sr-announcer")).toBe(firstContainer);
		});
	});

	describe("announce function", () => {
		it("returns an announce function", () => {
			const { result } = renderHook(() => useAnnouncer());

			expect(typeof result.current.announce).toBe("function");
		});

		it("sets text content of the live region", async () => {
			const { result } = renderHook(() => useAnnouncer());

			act(() => {
				result.current.announce("Test message");
			});

			// Wait for the setTimeout in announce
			await new Promise((resolve) => setTimeout(resolve, 150));

			const container = document.getElementById("sr-announcer");
			expect(container?.textContent).toBe("Test message");
		});

		it("clears previous content before announcing", async () => {
			const { result } = renderHook(() => useAnnouncer());

			act(() => {
				result.current.announce("First message");
			});

			await new Promise((resolve) => setTimeout(resolve, 150));

			act(() => {
				result.current.announce("Second message");
			});

			// Immediately after calling announce, content should be cleared
			const container = document.getElementById("sr-announcer");
			expect(container?.textContent).toBe("");

			// After timeout, new message appears
			await new Promise((resolve) => setTimeout(resolve, 150));
			expect(container?.textContent).toBe("Second message");
		});
	});

	describe("clear function", () => {
		it("returns a clear function", () => {
			const { result } = renderHook(() => useAnnouncer());

			expect(typeof result.current.clear).toBe("function");
		});

		it("clears the live region content", async () => {
			const { result } = renderHook(() => useAnnouncer());

			act(() => {
				result.current.announce("Test message");
			});

			await new Promise((resolve) => setTimeout(resolve, 150));

			act(() => {
				result.current.clear();
			});

			const container = document.getElementById("sr-announcer");
			expect(container?.textContent).toBe("");
		});
	});

	describe("politeness option", () => {
		it("updates politeness when option changes", () => {
			const { rerender } = renderHook(
				({ politeness }: { politeness: "polite" | "assertive" }) => useAnnouncer({ politeness }),
				{ initialProps: { politeness: "polite" } }
			);

			let container = document.getElementById("sr-announcer");
			expect(container?.getAttribute("aria-live")).toBe("polite");

			rerender({ politeness: "assertive" });

			container = document.getElementById("sr-announcer");
			expect(container?.getAttribute("aria-live")).toBe("assertive");
		});
	});
});

import { describe, expect, it, mock } from "bun:test";
import { renderHook } from "@testing-library/react";
import { useKeyboardShortcuts } from "./use-keyboard-shortcuts";

// ============================================================================
// Test Setup
// ============================================================================

function dispatchKeyDown(key: string, target?: Partial<HTMLElement>) {
	const event = new KeyboardEvent("keydown", {
		key,
		bubbles: true,
		cancelable: true,
	});

	// Mock the target if provided
	if (target) {
		Object.defineProperty(event, "target", {
			value: target,
			writable: false,
		});
	}

	document.dispatchEvent(event);
	return event;
}

// ============================================================================
// Tests
// ============================================================================

describe("useKeyboardShortcuts", () => {
	describe("number key selection", () => {
		it("calls onSelectOption with index 0 when pressing '1'", () => {
			const onSelectOption = mock(() => {});

			renderHook(() => useKeyboardShortcuts({ onSelectOption }));

			dispatchKeyDown("1");

			expect(onSelectOption).toHaveBeenCalledTimes(1);
			expect(onSelectOption).toHaveBeenCalledWith(0);
		});

		it("calls onSelectOption with index 4 when pressing '5'", () => {
			const onSelectOption = mock(() => {});

			renderHook(() => useKeyboardShortcuts({ onSelectOption }));

			dispatchKeyDown("5");

			expect(onSelectOption).toHaveBeenCalledTimes(1);
			expect(onSelectOption).toHaveBeenCalledWith(4);
		});

		it("calls onSelectOption with index 8 when pressing '9'", () => {
			const onSelectOption = mock(() => {});

			renderHook(() => useKeyboardShortcuts({ onSelectOption }));

			dispatchKeyDown("9");

			expect(onSelectOption).toHaveBeenCalledTimes(1);
			expect(onSelectOption).toHaveBeenCalledWith(8);
		});

		it("does not call onSelectOption for '0' key", () => {
			const onSelectOption = mock(() => {});

			renderHook(() => useKeyboardShortcuts({ onSelectOption }));

			dispatchKeyDown("0");

			expect(onSelectOption).not.toHaveBeenCalled();
		});

		it("does not call onSelectOption when callback not provided", () => {
			// Should not throw
			renderHook(() => useKeyboardShortcuts({}));

			dispatchKeyDown("1");
			// No assertion needed - just verify no error
		});
	});

	describe("submit action", () => {
		it("calls onSubmit when pressing Enter", () => {
			const onSubmit = mock(() => {});

			renderHook(() => useKeyboardShortcuts({ onSubmit }));

			dispatchKeyDown("Enter");

			expect(onSubmit).toHaveBeenCalledTimes(1);
		});

		it("does not call onSubmit when pressing Shift+Enter", () => {
			const onSubmit = mock(() => {});

			renderHook(() => useKeyboardShortcuts({ onSubmit }));

			const event = new KeyboardEvent("keydown", {
				key: "Enter",
				shiftKey: true,
				bubbles: true,
			});
			document.dispatchEvent(event);

			expect(onSubmit).not.toHaveBeenCalled();
		});

		it("does not call onSubmit when callback not provided", () => {
			renderHook(() => useKeyboardShortcuts({}));

			dispatchKeyDown("Enter");
			// No assertion needed - just verify no error
		});
	});

	describe("cancel action", () => {
		it("calls onCancel when pressing Escape", () => {
			const onCancel = mock(() => {});

			renderHook(() => useKeyboardShortcuts({ onCancel }));

			dispatchKeyDown("Escape");

			expect(onCancel).toHaveBeenCalledTimes(1);
		});

		it("does not call onCancel when callback not provided", () => {
			renderHook(() => useKeyboardShortcuts({}));

			dispatchKeyDown("Escape");
			// No assertion needed - just verify no error
		});
	});

	describe("enabled state", () => {
		it("does not respond to keys when disabled", () => {
			const onSelectOption = mock(() => {});
			const onSubmit = mock(() => {});
			const onCancel = mock(() => {});

			renderHook(() =>
				useKeyboardShortcuts({
					onSelectOption,
					onSubmit,
					onCancel,
					enabled: false,
				})
			);

			dispatchKeyDown("1");
			dispatchKeyDown("Enter");
			dispatchKeyDown("Escape");

			expect(onSelectOption).not.toHaveBeenCalled();
			expect(onSubmit).not.toHaveBeenCalled();
			expect(onCancel).not.toHaveBeenCalled();
		});

		it("responds to keys when enabled is true", () => {
			const onSelectOption = mock(() => {});

			renderHook(() =>
				useKeyboardShortcuts({
					onSelectOption,
					enabled: true,
				})
			);

			dispatchKeyDown("1");

			expect(onSelectOption).toHaveBeenCalledTimes(1);
		});

		it("responds to keys when enabled is not specified (defaults to true)", () => {
			const onSelectOption = mock(() => {});

			renderHook(() => useKeyboardShortcuts({ onSelectOption }));

			dispatchKeyDown("1");

			expect(onSelectOption).toHaveBeenCalledTimes(1);
		});
	});

	describe("input field handling", () => {
		it("does not respond when target is INPUT element", () => {
			const onSelectOption = mock(() => {});

			renderHook(() => useKeyboardShortcuts({ onSelectOption }));

			dispatchKeyDown("1", { tagName: "INPUT" });

			expect(onSelectOption).not.toHaveBeenCalled();
		});

		it("does not respond when target is TEXTAREA element", () => {
			const onSelectOption = mock(() => {});

			renderHook(() => useKeyboardShortcuts({ onSelectOption }));

			dispatchKeyDown("1", { tagName: "TEXTAREA" });

			expect(onSelectOption).not.toHaveBeenCalled();
		});

		it("does not respond when target is contentEditable", () => {
			const onSelectOption = mock(() => {});

			renderHook(() => useKeyboardShortcuts({ onSelectOption }));

			dispatchKeyDown("1", { tagName: "DIV", isContentEditable: true });

			expect(onSelectOption).not.toHaveBeenCalled();
		});

		it("responds when target is regular element", () => {
			const onSelectOption = mock(() => {});

			renderHook(() => useKeyboardShortcuts({ onSelectOption }));

			dispatchKeyDown("1", { tagName: "DIV", isContentEditable: false });

			expect(onSelectOption).toHaveBeenCalledTimes(1);
		});
	});

	describe("cleanup", () => {
		it("removes event listener on unmount", () => {
			const onSelectOption = mock(() => {});

			const { unmount } = renderHook(() => useKeyboardShortcuts({ onSelectOption }));

			unmount();

			dispatchKeyDown("1");

			expect(onSelectOption).not.toHaveBeenCalled();
		});

		it("removes event listener when disabled", () => {
			const onSelectOption = mock(() => {});

			const { rerender } = renderHook(
				({ enabled }) => useKeyboardShortcuts({ onSelectOption, enabled }),
				{ initialProps: { enabled: true } }
			);

			// First verify it works
			dispatchKeyDown("1");
			expect(onSelectOption).toHaveBeenCalledTimes(1);

			// Disable and verify cleanup
			rerender({ enabled: false });

			dispatchKeyDown("1");
			expect(onSelectOption).toHaveBeenCalledTimes(1); // Still 1, not 2
		});
	});

	describe("unhandled keys", () => {
		it("does not respond to letter keys", () => {
			const onSelectOption = mock(() => {});
			const onSubmit = mock(() => {});

			renderHook(() => useKeyboardShortcuts({ onSelectOption, onSubmit }));

			dispatchKeyDown("a");
			dispatchKeyDown("z");

			expect(onSelectOption).not.toHaveBeenCalled();
			expect(onSubmit).not.toHaveBeenCalled();
		});

		it("does not respond to arrow keys", () => {
			const onSelectOption = mock(() => {});

			renderHook(() => useKeyboardShortcuts({ onSelectOption }));

			dispatchKeyDown("ArrowUp");
			dispatchKeyDown("ArrowDown");

			expect(onSelectOption).not.toHaveBeenCalled();
		});

		it("does not respond to Tab key", () => {
			const onSubmit = mock(() => {});

			renderHook(() => useKeyboardShortcuts({ onSubmit }));

			dispatchKeyDown("Tab");

			expect(onSubmit).not.toHaveBeenCalled();
		});
	});
});

import { useCallback, useEffect } from "react";

export interface KeyboardShortcutsOptions {
	/** Called when a number key (1-9) is pressed */
	readonly onSelectOption?: (index: number) => void;
	/** Called when Enter is pressed */
	readonly onSubmit?: () => void;
	/** Called when Escape is pressed */
	readonly onCancel?: () => void;
	/** Whether shortcuts are enabled */
	readonly enabled?: boolean;
}

/**
 * Hook for keyboard shortcuts in exercise components.
 * Supports number keys for option selection, Enter for submit, Escape for cancel.
 */
export function useKeyboardShortcuts({
	onSelectOption,
	onSubmit,
	onCancel,
	enabled = true,
}: KeyboardShortcutsOptions) {
	const handleKeyDown = useCallback(
		(event: KeyboardEvent) => {
			if (!enabled) return;

			// Don't capture if user is typing in an input/textarea
			const target = event.target as HTMLElement;
			if (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable) {
				return;
			}

			// Number keys 1-9 for option selection
			if (onSelectOption && event.key >= "1" && event.key <= "9") {
				const index = Number.parseInt(event.key, 10) - 1;
				onSelectOption(index);
				event.preventDefault();
				return;
			}

			// Enter for submit
			if (onSubmit && event.key === "Enter" && !event.shiftKey) {
				onSubmit();
				event.preventDefault();
				return;
			}

			// Escape for cancel
			if (onCancel && event.key === "Escape") {
				onCancel();
				event.preventDefault();
				return;
			}
		},
		[enabled, onSelectOption, onSubmit, onCancel]
	);

	useEffect(() => {
		if (!enabled) return;

		document.addEventListener("keydown", handleKeyDown);
		return () => {
			document.removeEventListener("keydown", handleKeyDown);
		};
	}, [enabled, handleKeyDown]);
}

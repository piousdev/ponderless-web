/**
 * Props for the ConfirmDialog component
 */
export interface ConfirmDialogProps {
	/** Whether dialog is open */
	readonly open: boolean;
	/** Callback when open state changes */
	readonly onOpenChange: (open: boolean) => void;
	/** Dialog title */
	readonly title: string;
	/** Dialog description */
	readonly description?: string;
	/** Confirm button text */
	readonly confirmText?: string;
	/** Cancel button text */
	readonly cancelText?: string;
	/** Confirm button variant */
	readonly confirmVariant?: "default" | "destructive" | "outline" | "secondary" | "ghost" | "link";
	/** Callback when confirmed */
	readonly onConfirm: () => void | Promise<void>;
	/** Whether confirm action is loading */
	readonly isLoading?: boolean;
	/** Test ID for testing */
	readonly testId?: string;
}

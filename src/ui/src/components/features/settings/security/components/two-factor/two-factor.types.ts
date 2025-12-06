/**
 * Two-factor authentication status
 */
export interface TwoFactorStatus {
	readonly enabled: boolean;
	readonly backupCodesRemaining: number;
}

/**
 * Two-factor component props
 */
export interface TwoFactorProps {
	/** Initial 2FA status */
	readonly initialStatus?: TwoFactorStatus;
	/** Callback when 2FA status changes */
	readonly onStatusChange?: (enabled: boolean) => void;
}

/**
 * Two-factor setup dialog props
 */
export interface TwoFactorSetupDialogProps {
	/** Whether the dialog is open */
	readonly open: boolean;
	/** Callback to close the dialog */
	readonly onOpenChange: (open: boolean) => void;
	/** Callback when setup is complete */
	readonly onComplete: () => void;
}

/**
 * Backup codes dialog props
 */
export interface BackupCodesDialogProps {
	/** Whether the dialog is open */
	readonly open: boolean;
	/** Callback to close the dialog */
	readonly onOpenChange: (open: boolean) => void;
	/** Backup codes to display */
	readonly codes: readonly string[];
}

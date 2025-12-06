import type { TwoFactorStatus } from "./components/two-factor";

/**
 * Security content props
 */
export interface SecurityContentProps {
	/** Initial 2FA status */
	readonly twoFactorStatus?: TwoFactorStatus;
}

"use client";

import { useSecuritySettings } from "@/hooks";
import { QueryProvider } from "@/lib/query";
import { PasswordForm } from "./components/password-form";
import { SessionsList } from "./components/sessions-list";
import { TwoFactor } from "./components/two-factor";
import type { SecurityContentProps } from "./security-content.types";

/**
 * Section component for consistent layout
 */
function SecuritySection({
	label,
	description,
	children,
}: {
	readonly label: string;
	readonly description?: string;
	readonly children: React.ReactNode;
}) {
	return (
		<div className="grid grid-cols-1 gap-4 py-8 sm:grid-cols-3 sm:gap-12">
			<div>
				<h3 className="text-[13px] font-medium tracking-wide text-muted-foreground uppercase">
					{label}
				</h3>
				{description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
			</div>
			<div className="sm:col-span-2">{children}</div>
		</div>
	);
}

/**
 * Inner security content that uses React Query hooks
 */
function SecurityContentInner({ twoFactorStatus }: SecurityContentProps) {
	const { data: securitySettings } = useSecuritySettings();

	return (
		<div className="divide-y divide-border">
			<SecuritySection label="Password" description="Change or set your login password">
				<PasswordForm hasPassword={securitySettings?.hasPassword} />
			</SecuritySection>
			<SecuritySection label="Two-Factor Auth" description="Authenticator app verification">
				<TwoFactor initialStatus={twoFactorStatus} />
			</SecuritySection>
			<SecuritySection label="Sessions" description="Devices currently signed in">
				<SessionsList />
			</SecuritySection>
		</div>
	);
}

/**
 * Security settings content container.
 *
 * Renders all security-related settings:
 * - Password change form
 * - Two-factor authentication management
 * - Active sessions list
 *
 * @example
 * ```tsx
 * <SecurityContent
 *   twoFactorStatus={{ enabled: false, backupCodesRemaining: 0 }}
 * />
 * ```
 */
export function SecurityContent(props: SecurityContentProps) {
	return (
		<QueryProvider>
			<SecurityContentInner {...props} />
		</QueryProvider>
	);
}

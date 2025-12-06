"use client";

import type { AccountContentProps } from "./account-content.types";
import { DeleteAccount } from "./components/delete-account";
import { ExportData } from "./components/export-data";
import { PrivacySettings } from "./components/privacy-settings";

/**
 * Section component for consistent layout matching other settings pages
 */
function AccountSection({
	label,
	description,
	children,
	variant = "default",
}: {
	readonly label: string;
	readonly description?: string;
	readonly children: React.ReactNode;
	readonly variant?: "default" | "danger";
}) {
	return (
		<div className="grid grid-cols-1 gap-4 py-8 sm:grid-cols-3 sm:gap-12">
			<div>
				<h3
					className={`text-[13px] font-medium tracking-wide uppercase ${
						variant === "danger" ? "text-destructive" : "text-muted-foreground"
					}`}
				>
					{label}
				</h3>
				{description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
			</div>
			<div className="sm:col-span-2">{children}</div>
		</div>
	);
}

/**
 * Account settings content container.
 *
 * Renders all account-related settings:
 * - Data export
 * - Privacy settings
 * - Account deletion (danger zone)
 *
 * Uses the same two-column section layout as profile, security, and preferences
 * for visual consistency across settings.
 *
 * @example
 * ```tsx
 * <AccountContent user={user} />
 * ```
 */
export function AccountContent({ user, privacyPreferences }: AccountContentProps) {
	return (
		<div className="divide-y divide-border">
			<AccountSection label="Export Data" description="Download your personal data">
				<ExportData />
			</AccountSection>
			<AccountSection label="Privacy" description="Control profile visibility">
				<PrivacySettings defaultPreferences={privacyPreferences} />
			</AccountSection>
			<AccountSection
				label="Delete Account"
				description="Permanently remove your account"
				variant="danger"
			>
				<DeleteAccount userEmail={user.email} />
			</AccountSection>
		</div>
	);
}

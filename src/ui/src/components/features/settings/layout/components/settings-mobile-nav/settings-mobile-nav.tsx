"use client";

import { cn } from "@/lib/utils";
import type { SettingsNavItem } from "../../settings-layout.types";
import type { SettingsMobileNavProps } from "./settings-mobile-nav.types";

/**
 * Default navigation items for settings
 */
const DEFAULT_NAV_ITEMS: readonly SettingsNavItem[] = [
	{
		label: "Profile",
		href: "/settings/profile",
		icon: "User",
		description: "Manage your profile information",
	},
	{
		label: "Security",
		href: "/settings/security",
		icon: "Shield",
		description: "Password, 2FA, and sessions",
	},
	{
		label: "Preferences",
		href: "/settings/preferences",
		icon: "Settings",
		description: "Theme, language, and notifications",
	},
	{
		label: "Account",
		href: "/settings/account",
		icon: "CircleUser",
		description: "Data export and account management",
	},
] as const;

/**
 * Mobile navigation for settings pages.
 *
 * Displays a horizontal segmented control for navigating between settings sections.
 * Designed with a quiet luxury aesthetic: minimal, clean, and understated.
 *
 * @example
 * ```tsx
 * <SettingsMobileNav pathname="/settings/profile" />
 * ```
 */
export function SettingsMobileNav({ pathname, items = DEFAULT_NAV_ITEMS }: SettingsMobileNavProps) {
	return (
		<nav className="w-full" aria-label="Settings navigation">
			<div className="flex items-center rounded-lg bg-muted/50 p-1">
				{items.map((item) => {
					const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);

					return (
						<a
							key={item.href}
							href={item.href}
							aria-current={isActive ? "page" : undefined}
							className={cn(
								"flex-1 text-center px-3 py-2 text-sm font-medium rounded-md transition-all duration-200",
								"focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
								isActive
									? "bg-background text-foreground shadow-sm"
									: "text-muted-foreground hover:text-foreground"
							)}
						>
							{item.label}
						</a>
					);
				})}
			</div>
		</nav>
	);
}

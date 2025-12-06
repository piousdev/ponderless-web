"use client";

import { CircleUser, Download, KeyRound, Moon, Settings, Shield, Trash2, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { SettingsMobileNav } from "./components";
import type {
	SettingsHeaderProps,
	SettingsLayoutProps,
	SettingsNavItem,
	SettingsSidebarProps,
} from "./settings-layout.types";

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
 * Icon component map
 */
const ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
	User,
	Shield,
	Settings,
	CircleUser,
	KeyRound,
	Moon,
	Download,
	Trash2,
};

/**
 * Settings sidebar navigation component
 */
export function SettingsSidebar({ pathname, items = DEFAULT_NAV_ITEMS }: SettingsSidebarProps) {
	return (
		<nav className="flex flex-col gap-1" aria-label="Settings navigation">
			{items.map((item) => {
				const Icon = ICONS[item.icon];
				const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);

				return (
					<Button
						key={item.href}
						variant={isActive ? "secondary" : "ghost"}
						className={cn(
							"justify-start gap-3 h-auto py-3 px-3 w-full",
							isActive && "bg-secondary font-medium"
						)}
						asChild
					>
						<a href={item.href} aria-current={isActive ? "page" : undefined}>
							{Icon && <Icon className="h-4 w-4 shrink-0" />}
							<div className="flex flex-col items-start gap-0.5">
								<span>{item.label}</span>
								{item.description && (
									<span
										className={cn(
											"text-xs font-normal",
											isActive ? "text-secondary-foreground/70" : "text-muted-foreground"
										)}
									>
										{item.description}
									</span>
								)}
							</div>
						</a>
					</Button>
				);
			})}
		</nav>
	);
}

/**
 * Settings page header component
 */
export function SettingsHeader({ title, description }: SettingsHeaderProps) {
	return (
		<div className="space-y-1">
			<h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
			{description && <p className="text-sm text-muted-foreground">{description}</p>}
		</div>
	);
}

/**
 * Settings layout with sidebar navigation.
 *
 * Provides a consistent layout for all settings pages with:
 * - Sidebar navigation on the left
 * - Content area on the right
 * - Responsive design (stacked on mobile)
 *
 * @example
 * ```tsx
 * <SettingsLayout user={user} pathname="/settings/profile" title="Profile">
 *   <ProfileForm user={user} />
 * </SettingsLayout>
 * ```
 */
export function SettingsLayout({
	pathname,
	title = "Settings",
	description,
	children,
}: SettingsLayoutProps) {
	return (
		<div className="container max-w-6xl py-6 lg:py-10">
			{/* Mobile navigation - segmented control */}
			<div className="mb-6 md:hidden">
				<SettingsMobileNav pathname={pathname} />
			</div>

			<div className="flex flex-col gap-8 md:flex-row md:gap-12">
				{/* Sidebar - hidden on mobile */}
				<aside className="hidden md:block md:w-64 shrink-0">
					<div className="sticky top-6">
						<h2 className="mb-4 text-lg font-semibold">Settings</h2>
						<SettingsSidebar pathname={pathname} />
					</div>
				</aside>

				{/* Main content */}
				<main className="flex-1 min-w-0 space-y-6 md:space-y-8">
					<SettingsHeader title={title} description={description} />
					<div className="space-y-6 md:space-y-8">{children}</div>
				</main>
			</div>
		</div>
	);
}

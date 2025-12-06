"use client";

import { Fragment, useMemo } from "react";
import {
	Breadcrumb,
	BreadcrumbItem,
	BreadcrumbLink,
	BreadcrumbList,
	BreadcrumbPage,
	BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { useIsMobile } from "@/hooks";
import { NotificationBell, StreakIndicator, UserMenu } from "./components";
import type { HeaderProps } from "./header.types";

interface BreadcrumbSegment {
	readonly label: string;
	readonly href?: string;
}

/**
 * Format segment label for display
 * e.g., "feature-flags" → "Feature Flags", "ai-templates" → "AI Templates"
 */
function formatSegmentLabel(segment: string): string {
	return segment
		.split("-")
		.map((word) => word.charAt(0).toUpperCase() + word.slice(1))
		.join(" ");
}

/**
 * Generate breadcrumb segments from pathname
 * e.g., "/admin/settings" → [{ label: "Admin", href: "/admin" }, { label: "Settings" }]
 */
function generateBreadcrumbs(pathname: string): BreadcrumbSegment[] {
	const segments = pathname.split("/").filter(Boolean);
	return segments.map((segment, index) => {
		const isLast = index === segments.length - 1;
		const href = isLast ? undefined : `/${segments.slice(0, index + 1).join("/")}`;
		return { label: formatSegmentLabel(segment), href };
	});
}

/**
 * Application header with navigation, notifications, streak indicator, and user menu.
 *
 * Uses shadcn/ui patterns with:
 * - SidebarTrigger for mobile/collapsed toggle
 * - Breadcrumb navigation (auto-generated from pathname)
 * - Right-aligned actions (streak, notifications, user)
 *
 * @example
 * ```tsx
 * <Header pathname="/admin/settings" />
 * ```
 */
export function Header({ title, pathname, showSidebarToggle = true }: HeaderProps) {
	const isMobile = useIsMobile();

	const breadcrumbs = useMemo(() => {
		if (pathname) {
			return generateBreadcrumbs(pathname);
		}
		// Fallback to title if no pathname
		if (title) {
			return [{ label: title }];
		}
		return [];
	}, [pathname, title]);

	return (
		<header className="flex h-16 shrink-0 items-center gap-2 transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12">
			<div className="flex items-center gap-2 px-4">
				{showSidebarToggle && (
					<>
						<SidebarTrigger className={isMobile ? "-ml-1 h-11 w-11 [&>svg]:size-6" : "-ml-1"} />
						{!isMobile && (
							<Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
						)}
					</>
				)}
				{!isMobile && breadcrumbs.length > 0 && (
					<Breadcrumb>
						<BreadcrumbList>
							<BreadcrumbItem>
								<BreadcrumbLink href="/dashboard">Home</BreadcrumbLink>
							</BreadcrumbItem>
							{breadcrumbs.map((segment) => (
								<Fragment key={segment.label}>
									<BreadcrumbSeparator />
									<BreadcrumbItem>
										{segment.href ? (
											<BreadcrumbLink href={segment.href}>{segment.label}</BreadcrumbLink>
										) : (
											<BreadcrumbPage>{segment.label}</BreadcrumbPage>
										)}
									</BreadcrumbItem>
								</Fragment>
							))}
						</BreadcrumbList>
					</Breadcrumb>
				)}
			</div>

			<div className="ml-auto flex items-center gap-2 px-4">
				<StreakIndicator />
				<NotificationBell />
				<Separator orientation="vertical" className="data-[orientation=vertical]:h-6" />
				<UserMenu />
			</div>
		</header>
	);
}

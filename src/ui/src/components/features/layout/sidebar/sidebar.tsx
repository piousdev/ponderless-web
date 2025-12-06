import { useMemo } from "react";
import {
	Sidebar as ShadcnSidebar,
	SidebarContent,
	SidebarFooter,
	SidebarHeader,
	SidebarMenu,
	SidebarMenuButton,
	SidebarMenuItem,
	SidebarRail,
} from "@/components/ui/sidebar";
import { Nav } from "./components/nav";
import { SidebarUser } from "./components/user";
import type { NavSection, SidebarProps, UserRole } from "./sidebar.types";

/**
 * Default navigation sections for the app
 */
const DEFAULT_SECTIONS: readonly NavSection[] = [
	{
		items: [
			{ label: "Dashboard", href: "/dashboard", icon: "Home" },
			{ label: "Practice", href: "/practice", icon: "BookOpen" },
			{ label: "Progress", href: "/progress", icon: "BarChart3" },
			{ label: "Achievements", href: "/achievements", icon: "Trophy" },
			{ label: "Settings", href: "/settings", icon: "Settings" },
			// Admin collapsible menu - only visible to admin roles
			{
				label: "Admin",
				icon: "Shield",
				roles: ["super_admin", "admin", "moderator"],
				children: [
					{
						title: "Overview",
						items: [{ label: "Dashboard", href: "/admin" }],
					},
					{
						title: "Content",
						items: [
							{ label: "Exercises", href: "/admin/exercises" },
							{ label: "Modules", href: "/admin/modules" },
							{ label: "AI Templates", href: "/admin/ai-templates" },
						],
					},
					{
						title: "Users",
						roles: ["super_admin", "admin"],
						items: [
							{ label: "User Management", href: "/admin/users" },
							{ label: "Subscriptions", href: "/admin/subscriptions" },
							{ label: "Plans", href: "/admin/plans", roles: ["super_admin"] },
						],
					},
					{
						title: "Feedback",
						items: [{ label: "User Feedback", href: "/admin/feedback" }],
					},
					{
						title: "Analytics",
						items: [{ label: "Reports", href: "/admin/analytics" }],
					},
					{
						title: "System",
						roles: ["super_admin"],
						items: [
							{ label: "Feature Flags", href: "/admin/feature-flags" },
							{ label: "Settings", href: "/admin/settings" },
							{ label: "Jobs", href: "/admin/jobs" },
							{ label: "Audit Log", href: "/admin/audit-log" },
						],
					},
				],
			},
		],
	},
] as const;

/**
 * Filter sections and items based on user role
 */
function filterSectionsByRole(
	sections: readonly NavSection[],
	userRole: UserRole | undefined
): NavSection[] {
	return sections
		.filter((section) => {
			// If section has role restrictions, check if user has required role
			if (section.roles && section.roles.length > 0) {
				if (!userRole) return false;
				return section.roles.includes(userRole);
			}
			return true;
		})
		.map((section) => ({
			...section,
			// Filter items within section based on role
			items: section.items
				.filter((item) => {
					if (item.roles && item.roles.length > 0) {
						if (!userRole) return false;
						return item.roles.includes(userRole);
					}
					return true;
				})
				.map((item) => {
					// Also filter children groups if present
					if (item.children) {
						return {
							...item,
							children: item.children
								.filter((group) => {
									if (group.roles && group.roles.length > 0) {
										if (!userRole) return false;
										return group.roles.includes(userRole);
									}
									return true;
								})
								.map((group) => ({
									...group,
									// Filter sub-items within group
									items: group.items.filter((subItem) => {
										if (subItem.roles && subItem.roles.length > 0) {
											if (!userRole) return false;
											return subItem.roles.includes(userRole);
										}
										return true;
									}),
								}))
								.filter((group) => group.items.length > 0),
						};
					}
					return item;
				}),
		}))
		.filter((section) => section.items.length > 0); // Remove empty sections
}

/**
 * Application sidebar with navigation and user info.
 *
 * Uses shadcn/ui sidebar blocks pattern with:
 * - Collapsible icon mode support
 * - SidebarRail for drag-to-resize
 * - Grouped navigation sections
 * - Role-based navigation filtering
 * - User dropdown in footer
 *
 * @example
 * ```tsx
 * <Sidebar user={user} pathname={pathname} />
 * ```
 */
export function Sidebar({ user, sections = DEFAULT_SECTIONS, pathname = "/" }: SidebarProps) {
	// Filter sections and items based on user role
	const effectiveSections = useMemo(() => {
		return filterSectionsByRole(sections, user?.role);
	}, [user?.role, sections]);

	return (
		<ShadcnSidebar collapsible="icon">
			<SidebarHeader className="group-data-[collapsible=icon]:p-2">
				<SidebarMenu className="group-data-[collapsible=icon]:items-center">
					<SidebarMenuItem>
						<SidebarMenuButton
							size="lg"
							asChild
							className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
						>
							<a href="/dashboard">
								<div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
									<span className="text-lg font-bold">P</span>
								</div>
								<div className="grid flex-1 text-left text-sm leading-tight">
									<span className="truncate font-semibold">Ponderless</span>
									<span className="truncate text-xs text-muted-foreground">Critical Thinking</span>
								</div>
							</a>
						</SidebarMenuButton>
					</SidebarMenuItem>
				</SidebarMenu>
			</SidebarHeader>

			<SidebarContent>
				<Nav sections={effectiveSections} pathname={pathname} />
			</SidebarContent>

			<SidebarFooter className="group-data-[collapsible=icon]:p-2">
				<SidebarUser />
			</SidebarFooter>

			<SidebarRail />
		</ShadcnSidebar>
	);
}

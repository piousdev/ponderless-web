import {
	BarChart3,
	BookOpen,
	Boxes,
	ChevronRight,
	Clock,
	Cog,
	CreditCard,
	Dumbbell,
	FileText,
	Flag,
	Home,
	LayoutDashboard,
	type LucideIcon,
	MessageSquare,
	Settings,
	Shield,
	Sparkles,
	TrendingUp,
	Trophy,
	Users,
} from "lucide-react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import {
	SidebarGroup,
	SidebarGroupContent,
	SidebarGroupLabel,
	SidebarMenu,
	SidebarMenuBadge,
	SidebarMenuButton,
	SidebarMenuItem,
	SidebarMenuSub,
	SidebarMenuSubButton,
	SidebarMenuSubItem,
} from "@/components/ui/sidebar";
import type { NavItem } from "../../sidebar.types";
import type { NavProps } from "./nav.types";

/**
 * Icon mapping from string names to Lucide components
 */
const ICONS: Readonly<Record<string, LucideIcon>> = {
	// App navigation
	Home,
	BookOpen,
	Trophy,
	BarChart3,
	Settings,
	Dumbbell,
	Shield,
	// Admin navigation
	LayoutDashboard,
	Boxes,
	Sparkles,
	Users,
	CreditCard,
	MessageSquare,
	TrendingUp,
	Flag,
	Cog,
	Clock,
	FileText,
} as const;

/**
 * Check if a path exactly matches a given href
 * Used for sub-items in collapsible menus where only exact match should highlight
 */
function isExactPathMatch(pathname: string, href: string): boolean {
	return pathname === href;
}

/**
 * Check if a path exactly matches or is a child of a given href
 * Used for top-level items where child paths should also highlight
 */
function isPathMatch(pathname: string, href: string): boolean {
	// Exact match
	if (pathname === href) return true;
	// Child path (must have / after the base path)
	if (pathname.startsWith(`${href}/`)) return true;
	return false;
}

/**
 * Check if any child item is active (for highlighting parent collapsible)
 * Uses exact match since sub-items should only highlight on exact path
 */
function hasActiveChild(item: NavItem, pathname: string): boolean {
	if (!item.children) return false;
	return item.children.some((group) =>
		group.items.some((subItem) => isExactPathMatch(pathname, subItem.href))
	);
}

/**
 * Render a collapsible menu item with grouped sub-items
 */
function CollapsibleNavItem({
	item,
	pathname,
}: {
	readonly item: NavItem;
	readonly pathname: string;
}) {
	const Icon = ICONS[item.icon];
	const isChildActive = hasActiveChild(item, pathname);

	return (
		<Collapsible
			asChild
			defaultOpen={item.defaultOpen || isChildActive}
			className="group/collapsible"
		>
			<SidebarMenuItem>
				<CollapsibleTrigger asChild>
					<SidebarMenuButton tooltip={item.label} isActive={isChildActive}>
						{Icon && <Icon />}
						<span>{item.label}</span>
						<ChevronRight className="ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" />
					</SidebarMenuButton>
				</CollapsibleTrigger>
				<CollapsibleContent>
					<SidebarMenuSub>
						{item.children?.map((group) => (
							<div key={group.title}>
								<div className="px-2 py-1.5 text-xs font-medium text-muted-foreground">
									{group.title}
								</div>
								{group.items.map((subItem) => {
									const isSubActive = isExactPathMatch(pathname, subItem.href);
									return (
										<SidebarMenuSubItem key={subItem.href}>
											<SidebarMenuSubButton asChild isActive={isSubActive}>
												<a href={subItem.href}>
													<span>{subItem.label}</span>
												</a>
											</SidebarMenuSubButton>
										</SidebarMenuSubItem>
									);
								})}
							</div>
						))}
					</SidebarMenuSub>
				</CollapsibleContent>
			</SidebarMenuItem>
		</Collapsible>
	);
}

/**
 * Navigation menu with grouped sections.
 *
 * Uses shadcn/ui sidebar blocks pattern with:
 * - Auto tooltips when sidebar is collapsed (via SidebarMenuButton tooltip prop)
 * - Section labels that hide in icon mode
 * - Badge support for notification counts
 * - Collapsible items with grouped sub-navigation
 *
 * @example
 * ```tsx
 * <Nav sections={sections} pathname="/practice" />
 * ```
 */
export function Nav({ sections, pathname = "/" }: NavProps) {
	return (
		<>
			{sections.map((section, index) => (
				<SidebarGroup
					key={section.title ?? `section-${index}`}
					className="group-data-[collapsible=icon]:p-2"
				>
					{section.title && <SidebarGroupLabel>{section.title}</SidebarGroupLabel>}
					<SidebarGroupContent>
						<SidebarMenu className="group-data-[collapsible=icon]:items-center group-data-[collapsible=icon]:gap-2">
							{section.items.map((item) => {
								// If item has children, render as collapsible
								if (item.children && item.children.length > 0) {
									return <CollapsibleNavItem key={item.label} item={item} pathname={pathname} />;
								}

								// Regular nav item
								const Icon = ICONS[item.icon];
								const isActive =
									item.isActive ?? (item.href ? isPathMatch(pathname, item.href) : false);

								return (
									<SidebarMenuItem key={item.href ?? item.label}>
										<SidebarMenuButton
											asChild={!!item.href}
											isActive={isActive}
											tooltip={item.label}
										>
											{item.href ? (
												<a href={item.href}>
													{Icon && <Icon />}
													<span>{item.label}</span>
												</a>
											) : (
												<>
													{Icon && <Icon />}
													<span>{item.label}</span>
												</>
											)}
										</SidebarMenuButton>
										{item.badge !== undefined && item.badge > 0 && (
											<SidebarMenuBadge>{item.badge}</SidebarMenuBadge>
										)}
									</SidebarMenuItem>
								);
							})}
						</SidebarMenu>
					</SidebarGroupContent>
				</SidebarGroup>
			))}
		</>
	);
}

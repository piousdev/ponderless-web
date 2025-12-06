import { BadgeCheck, Bell, ChevronsUpDown, LogOut, User as UserIcon } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuGroup,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
	SidebarMenu,
	SidebarMenuButton,
	SidebarMenuItem,
	useSidebar,
} from "@/components/ui/sidebar";
import { signOut, useSession } from "@/lib/auth";

/**
 * Get initials from user name
 */
function getInitials(name: string | null | undefined): string {
	if (!name) return "?";
	return name
		.split(" ")
		.map((part) => part[0])
		.join("")
		.toUpperCase()
		.slice(0, 2);
}

/**
 * User info and dropdown menu in sidebar footer.
 *
 * Uses useAuth() hook for reactive user data that updates
 * when profile changes are made anywhere in the app.
 *
 * Uses shadcn/ui sidebar blocks pattern with:
 * - Collapsible icon mode support
 * - Dropdown menu opening to the right when collapsed
 * - User avatar, name, and email display
 *
 * @example
 * ```tsx
 * <SidebarUser />
 * ```
 */
export function SidebarUser() {
	const { data: session } = useSession();
	const user = session?.user ?? null;
	const { isMobile } = useSidebar();

	if (!user) {
		return (
			<SidebarMenu>
				<SidebarMenuItem>
					<SidebarMenuButton asChild>
						<a href="/login">
							<UserIcon />
							<span>Sign In</span>
						</a>
					</SidebarMenuButton>
				</SidebarMenuItem>
			</SidebarMenu>
		);
	}

	const handleSignOut = async () => {
		await signOut();
		window.location.href = "/login";
	};

	return (
		<SidebarMenu className="group-data-[collapsible=icon]:items-center">
			<SidebarMenuItem>
				<DropdownMenu>
					<DropdownMenuTrigger asChild>
						<SidebarMenuButton
							size="lg"
							className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
						>
							<Avatar className="h-8 w-8 rounded-lg">
								<AvatarImage src={user.image ?? undefined} alt={user.name ?? "User"} />
								<AvatarFallback className="rounded-lg">{getInitials(user.name)}</AvatarFallback>
							</Avatar>
							<div className="grid flex-1 text-left text-sm leading-tight">
								<span className="truncate font-semibold">{user.name}</span>
								<span className="truncate text-xs text-muted-foreground">{user.email}</span>
							</div>
							<ChevronsUpDown className="ml-auto size-4" />
						</SidebarMenuButton>
					</DropdownMenuTrigger>
					<DropdownMenuContent
						className={
							isMobile
								? "w-[--radix-dropdown-menu-trigger-width] min-w-64 rounded-lg"
								: "w-[--radix-dropdown-menu-trigger-width] min-w-56 rounded-lg"
						}
						side={isMobile ? "bottom" : "right"}
						align="end"
						sideOffset={4}
					>
						<DropdownMenuLabel className="p-0 font-normal">
							<div
								className={
									isMobile
										? "flex items-center gap-2.5 px-2 py-2 text-left text-base"
										: "flex items-center gap-2 px-1 py-1.5 text-left text-sm"
								}
							>
								<Avatar className={isMobile ? "h-10 w-10 rounded-lg" : "h-8 w-8 rounded-lg"}>
									<AvatarImage src={user.image ?? undefined} alt={user.name ?? "User"} />
									<AvatarFallback className="rounded-lg">{getInitials(user.name)}</AvatarFallback>
								</Avatar>
								<div
									className={
										isMobile
											? "grid flex-1 text-left text-base leading-tight"
											: "grid flex-1 text-left text-sm leading-tight"
									}
								>
									<span className="truncate font-semibold">{user.name}</span>
									<span
										className={
											isMobile
												? "truncate text-sm text-muted-foreground"
												: "truncate text-xs text-muted-foreground"
										}
									>
										{user.email}
									</span>
								</div>
							</div>
						</DropdownMenuLabel>
						<DropdownMenuSeparator />
						<DropdownMenuGroup>
							<DropdownMenuItem asChild className={isMobile ? "h-11 text-base" : ""}>
								<a href="/settings/account">
									<BadgeCheck className={isMobile ? "mr-2.5 size-5" : "mr-2 size-4"} />
									Account
								</a>
							</DropdownMenuItem>
							<DropdownMenuItem asChild className={isMobile ? "h-11 text-base" : ""}>
								<a href="/settings/notifications">
									<Bell className={isMobile ? "mr-2.5 size-5" : "mr-2 size-4"} />
									Notifications
								</a>
							</DropdownMenuItem>
						</DropdownMenuGroup>
						<DropdownMenuSeparator />
						<DropdownMenuItem onClick={handleSignOut} className={isMobile ? "h-11 text-base" : ""}>
							<LogOut className={isMobile ? "mr-2.5 size-5" : "mr-2 size-4"} />
							Sign Out
						</DropdownMenuItem>
					</DropdownMenuContent>
				</DropdownMenu>
			</SidebarMenuItem>
		</SidebarMenu>
	);
}

import { LogOut, Settings, User as UserIcon } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useIsMobile } from "@/hooks";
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
 * User dropdown menu for header.
 *
 * Uses useAuth() hook for reactive user data that updates
 * when profile changes are made anywhere in the app.
 *
 * @example
 * ```tsx
 * <UserMenu />
 * ```
 */
export function UserMenu() {
	const isMobile = useIsMobile();
	const { data: session } = useSession();
	const user = session?.user ?? null;

	if (!user) {
		return (
			<Button variant="ghost" size="sm" className={isMobile ? "h-11 px-4 text-base" : ""} asChild>
				<a href="/login">Sign In</a>
			</Button>
		);
	}

	const handleSignOut = async () => {
		await signOut();
		window.location.href = "/login";
	};

	return (
		<DropdownMenu>
			<DropdownMenuTrigger asChild>
				<Button
					variant="ghost"
					className={isMobile ? "relative h-11 w-11 rounded-full" : "relative h-8 w-8 rounded-full"}
				>
					<Avatar className={isMobile ? "h-10 w-10" : "h-8 w-8"}>
						<AvatarImage src={user.image ?? undefined} alt={user.name ?? "User"} />
						<AvatarFallback>{getInitials(user.name)}</AvatarFallback>
					</Avatar>
				</Button>
			</DropdownMenuTrigger>
			<DropdownMenuContent
				className={isMobile ? "w-64" : "w-56"}
				align={isMobile ? "center" : "end"}
				collisionPadding={20}
				forceMount
			>
				<DropdownMenuLabel className="font-normal">
					<div className={isMobile ? "flex flex-col space-y-1.5 py-1" : "flex flex-col space-y-1"}>
						<p
							className={
								isMobile ? "text-base font-medium leading-none" : "text-sm font-medium leading-none"
							}
						>
							{user.name}
						</p>
						<p
							className={
								isMobile
									? "text-sm leading-none text-muted-foreground"
									: "text-xs leading-none text-muted-foreground"
							}
						>
							{user.email}
						</p>
					</div>
				</DropdownMenuLabel>
				<DropdownMenuSeparator />
				<DropdownMenuItem asChild className={isMobile ? "h-11 text-base" : ""}>
					<a href="/profile">
						<UserIcon className={isMobile ? "mr-2.5 h-5 w-5" : "mr-2 h-4 w-4"} />
						Profile
					</a>
				</DropdownMenuItem>
				<DropdownMenuItem asChild className={isMobile ? "h-11 text-base" : ""}>
					<a href="/settings">
						<Settings className={isMobile ? "mr-2.5 h-5 w-5" : "mr-2 h-4 w-4"} />
						Settings
					</a>
				</DropdownMenuItem>
				<DropdownMenuSeparator />
				<DropdownMenuItem onClick={handleSignOut} className={isMobile ? "h-11 text-base" : ""}>
					<LogOut className={isMobile ? "mr-2.5 h-5 w-5" : "mr-2 h-4 w-4"} />
					Sign Out
				</DropdownMenuItem>
			</DropdownMenuContent>
		</DropdownMenu>
	);
}

import * as React from "react";
import {
	Breadcrumb,
	BreadcrumbItem,
	BreadcrumbLink,
	BreadcrumbList,
	BreadcrumbPage,
	BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { cn } from "@/lib/utils";
import type { AdminPageHeaderProps } from "./page-header.types";

/**
 * Admin page header with title, description, breadcrumbs, and action buttons.
 *
 * Provides consistent header layout across admin pages.
 *
 * @example
 * ```tsx
 * <AdminPageHeader
 *   title="Users"
 *   description="Manage user accounts and permissions"
 *   breadcrumbs={[
 *     { label: "Admin", href: "/admin" },
 *     { label: "Users" },
 *   ]}
 *   actions={
 *     <Button>
 *       <Plus className="mr-2 h-4 w-4" />
 *       Add User
 *     </Button>
 *   }
 * />
 * ```
 */
export function AdminPageHeader({
	title,
	description,
	breadcrumbs,
	actions,
	className,
	testId = "admin-page-header",
}: AdminPageHeaderProps) {
	return (
		<div className={cn("space-y-4", className)} data-testid={testId}>
			{breadcrumbs && breadcrumbs.length > 0 && (
				<Breadcrumb>
					<BreadcrumbList>
						{breadcrumbs.map((item, index) => {
							const isLast = index === breadcrumbs.length - 1;
							return (
								<React.Fragment key={item.label}>
									{index > 0 && <BreadcrumbSeparator />}
									<BreadcrumbItem>
										{isLast || !item.href ? (
											<BreadcrumbPage>{item.label}</BreadcrumbPage>
										) : (
											<BreadcrumbLink href={item.href}>{item.label}</BreadcrumbLink>
										)}
									</BreadcrumbItem>
								</React.Fragment>
							);
						})}
					</BreadcrumbList>
				</Breadcrumb>
			)}

			<div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
				<div className="space-y-1">
					<h1 className="text-2xl font-bold tracking-tight">{title}</h1>
					{description && <p className="text-muted-foreground">{description}</p>}
				</div>

				{actions && <div className="flex items-center gap-2">{actions}</div>}
			</div>
		</div>
	);
}

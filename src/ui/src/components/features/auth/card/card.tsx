import {
	CardContent,
	CardDescription,
	CardFooter,
	CardHeader,
	CardTitle,
	Card as ShadcnCard,
} from "@/components/ui/card";
import type { CardProps } from "./card.types";

/**
 * Centered card for authentication pages.
 *
 * @example
 * ```tsx
 * <Card title="Sign In" description="Enter your credentials">
 *   <LoginForm />
 * </Card>
 * ```
 */
export function Card({ title, description, children, footer, showLogo = true }: CardProps) {
	return (
		<div className="flex min-h-screen items-center justify-center p-4">
			<div className="w-full max-w-md space-y-6">
				{showLogo && (
					<div className="flex justify-center">
						<a href="/" className="flex items-center gap-2">
							<div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
								<span className="text-xl font-bold">P</span>
							</div>
							<span className="text-xl font-semibold">Ponderless</span>
						</a>
					</div>
				)}

				<ShadcnCard>
					<CardHeader className="space-y-1 text-center">
						<CardTitle className="text-2xl font-bold">{title}</CardTitle>
						{description && <CardDescription>{description}</CardDescription>}
					</CardHeader>
					<CardContent>{children}</CardContent>
					{footer && <CardFooter>{footer}</CardFooter>}
				</ShadcnCard>
			</div>
		</div>
	);
}

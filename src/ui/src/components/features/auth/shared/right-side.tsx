import { cn } from "@/lib/utils";

interface RightSideProps {
	readonly title: string;
	readonly description: string;
	readonly className?: string;
	readonly children: React.ReactNode;
}

export const RightSide = ({ title, description, className, children }: RightSideProps) => {
	return (
		<div className={cn("flex items-center justify-center py-12 px-4", className)}>
			<div className="mx-auto grid w-full max-w-md gap-6">
				<div className="grid gap-2 text-center">
					<h1 className="text-3xl font-bold">{title}</h1>
					<p className="text-balance text-muted-foreground">{description}</p>
				</div>
				{children}
			</div>
		</div>
	);
};

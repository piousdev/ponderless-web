import gsap from "gsap";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

interface LeftSideProps {
	readonly logo: string | React.ReactNode;
	readonly title: string;
	readonly description: string | string[];
	readonly className?: string;
}

export const LeftSide = ({ logo, title, description, className }: LeftSideProps) => {
	const textRef = useRef<HTMLParagraphElement>(null);
	const [currentIndex, setCurrentIndex] = useState(0);
	const descriptions = Array.isArray(description) ? description : [description];

	useEffect(() => {
		if (descriptions.length <= 1) return;

		const timeline = gsap.timeline({ repeat: -1 });
		const textElement = textRef.current;

		if (textElement) {
			timeline
				.to(textElement, {
					opacity: 0,
					duration: 0.5,
					delay: 5,
					onComplete: () => {
						setCurrentIndex((prev) => (prev + 1) % descriptions.length);
					},
				})
				.to(textElement, {
					opacity: 1,
					duration: 0.5,
				});
		}

		return () => {
			timeline.kill();
		};
	}, [descriptions.length]);

	return (
		<div className={cn("hidden bg-muted lg:block relative", className)}>
			<div className="absolute inset-0 bg-primary/90" />
			<div className="relative z-20 flex h-full flex-col p-10 text-primary-foreground">
				<div className="flex items-center gap-2 text-lg font-medium">
					<div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-foreground text-primary">
						{logo}
					</div>
					{title}
				</div>
				<div className="mt-auto">
					<blockquote className="space-y-2">
						<p ref={textRef} className="text-4xl font-bold min-h-[80px]">
							{descriptions[currentIndex]}
						</p>
					</blockquote>
				</div>
			</div>
		</div>
	);
};

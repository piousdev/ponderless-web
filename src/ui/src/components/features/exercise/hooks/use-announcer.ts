import { useCallback, useEffect, useRef } from "react";

export interface AnnouncerOptions {
	/** Politeness level for the announcement */
	readonly politeness?: "polite" | "assertive";
}

/**
 * Hook for making screen reader announcements using ARIA live regions.
 * Creates a visually hidden live region that announces messages to screen readers.
 */
export function useAnnouncer(options: AnnouncerOptions = {}) {
	const { politeness = "polite" } = options;
	const containerRef = useRef<HTMLDivElement | null>(null);

	// Create the live region on mount
	useEffect(() => {
		// Create container if it doesn't exist
		let container = document.getElementById("sr-announcer") as HTMLDivElement | null;

		if (!container) {
			container = document.createElement("div");
			container.id = "sr-announcer";
			container.setAttribute("aria-live", politeness);
			container.setAttribute("aria-atomic", "true");
			container.setAttribute("role", "status");
			// Visually hidden but accessible to screen readers
			container.style.cssText = `
				position: absolute;
				width: 1px;
				height: 1px;
				padding: 0;
				margin: -1px;
				overflow: hidden;
				clip: rect(0, 0, 0, 0);
				white-space: nowrap;
				border: 0;
			`;
			document.body.appendChild(container);
		}

		containerRef.current = container;

		// Update politeness if it changes
		container.setAttribute("aria-live", politeness);

		// Cleanup - only remove if we created it and no other hooks are using it
		return () => {
			// Don't remove the container on cleanup as other components might use it
		};
	}, [politeness]);

	const announce = useCallback((message: string) => {
		if (!containerRef.current) return;

		// Clear previous announcement
		containerRef.current.textContent = "";

		// Use setTimeout to ensure the DOM change triggers a new announcement
		setTimeout(() => {
			if (containerRef.current) {
				containerRef.current.textContent = message;
			}
		}, 100);
	}, []);

	const clear = useCallback(() => {
		if (containerRef.current) {
			containerRef.current.textContent = "";
		}
	}, []);

	return { announce, clear };
}

/**
 * Props for the AnalysisTab component
 */
export interface AnalysisTabProps {
	/** Whether the user has premium access */
	readonly isPremium: boolean;
	/** Custom class name for styling */
	readonly className?: string;
}

/**
 * Analysis type metadata for display
 */
export interface AnalysisTypeInfo {
	readonly type: "causal_analysis" | "guided_analysis";
	readonly title: string;
	readonly description: string;
	readonly icon: string;
	readonly duration: string;
}

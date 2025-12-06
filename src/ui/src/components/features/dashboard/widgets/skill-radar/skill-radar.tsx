"use client";

import { Radar as RadarIcon } from "lucide-react";
import { PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
	type ChartConfig,
	ChartContainer,
	ChartTooltip,
	ChartTooltipContent,
} from "@/components/ui/chart";
import { Skeleton } from "@/components/ui/skeleton";
import type { SkillDataPoint, SkillRadarProps } from "./skill-radar.types";

const chartConfig: ChartConfig = {
	level: {
		label: "Level",
		color: "hsl(var(--chart-1))",
	},
};

/**
 * Short names for modules to fit in radar chart
 */
const moduleShortNames: Record<string, string> = {
	"hypothesis-generation": "Hypothesis",
	"scenario-speculation": "Scenario",
	"bias-recognition": "Bias",
	"argument-evaluation": "Argument",
	"decision-frameworks": "Decision",
	"execution-under-uncertainty": "Execution",
};

/**
 * Displays skill levels across all 6 modules as a radar chart
 *
 * @example
 * ```tsx
 * <SkillRadar data={modulesProgress} />
 * ```
 */
export function SkillRadar({
	data,
	loading = false,
	title = "Skill Overview",
	className,
}: SkillRadarProps) {
	if (loading) {
		return (
			<Card className={className}>
				<CardHeader className="p-4 pb-2 sm:p-6 sm:pb-2">
					<Skeleton className="h-4 w-24 sm:h-5 sm:w-32" />
				</CardHeader>
				<CardContent className="flex justify-center p-4 pt-0 sm:p-6 sm:pt-0">
					<Skeleton className="h-[180px] w-[180px] rounded-full sm:h-[250px] sm:w-[250px]" />
				</CardContent>
			</Card>
		);
	}

	// Transform module progress to radar data
	const radarData: SkillDataPoint[] =
		data?.map((module) => ({
			skill: module.module.name,
			shortName:
				moduleShortNames[module.module.slug] ??
				module.module.name.split(" ")[0] ??
				module.module.name,
			level: module.currentLevel,
			maxLevel: 10,
			progress: (module.currentLevel / 10) * 100,
		})) ?? [];

	const hasProgress = radarData.some((d) => d.level > 0);

	return (
		<Card className={className}>
			<CardHeader className="p-4 pb-2 sm:p-6 sm:pb-2">
				<CardTitle className="flex items-center gap-2 text-sm font-medium sm:text-base">
					<RadarIcon className="h-3 w-3 sm:h-4 sm:w-4" />
					{title}
				</CardTitle>
			</CardHeader>
			<CardContent className="p-4 pt-0 sm:p-6 sm:pt-0">
				{radarData.length === 0 ? (
					<div className="flex h-[180px] flex-col items-center justify-center text-center sm:h-[250px]">
						<p className="text-xs text-muted-foreground sm:text-sm">No module data available</p>
					</div>
				) : !hasProgress ? (
					<div className="flex h-[180px] flex-col items-center justify-center text-center sm:h-[250px]">
						<p className="text-xs text-muted-foreground sm:text-sm">Start your journey!</p>
						<p className="text-[10px] text-muted-foreground/70 sm:text-xs">
							Complete exercises to build your skills
						</p>
					</div>
				) : (
					<ChartContainer
						config={chartConfig}
						className="mx-auto h-[180px] w-full max-w-[220px] sm:h-[250px] sm:max-w-[300px]"
					>
						<RadarChart data={radarData}>
							<PolarGrid />
							<PolarAngleAxis
								dataKey="shortName"
								tick={{ fontSize: 9 }}
								className="text-[9px] sm:text-[11px]"
							/>
							<PolarRadiusAxis angle={30} domain={[0, 10]} tick={{ fontSize: 8 }} />
							<ChartTooltip
								content={
									<ChartTooltipContent
										formatter={(value, _name, props) => (
											<div className="flex flex-col gap-1">
												<span className="font-medium">{props.payload?.skill}</span>
												<span>
													Level {value} of {props.payload?.maxLevel}
												</span>
											</div>
										)}
									/>
								}
							/>
							<Radar
								name="Level"
								dataKey="level"
								stroke="var(--color-level)"
								fill="var(--color-level)"
								fillOpacity={0.5}
								strokeWidth={2}
							/>
						</RadarChart>
					</ChartContainer>
				)}
			</CardContent>
		</Card>
	);
}

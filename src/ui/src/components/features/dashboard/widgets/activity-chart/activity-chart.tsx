"use client";

import { CalendarDays } from "lucide-react";
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
	type ChartConfig,
	ChartContainer,
	ChartTooltip,
	ChartTooltipContent,
} from "@/components/ui/chart";
import { Skeleton } from "@/components/ui/skeleton";
import type { ActivityChartProps } from "./activity-chart.types";

const chartConfig: ChartConfig = {
	exercisesCompleted: {
		label: "Exercises",
		color: "hsl(var(--chart-1))",
	},
	score: {
		label: "Score",
		color: "hsl(var(--chart-2))",
	},
};

/**
 * Displays weekly activity as an area chart
 *
 * Shows exercises completed and scores over time
 *
 * @example
 * ```tsx
 * <ActivityChart data={weeklyStats.dailyStats} />
 * ```
 */
export function ActivityChart({
	data,
	loading = false,
	title = "Activity This Week",
	className,
}: ActivityChartProps) {
	if (loading) {
		return (
			<Card className={className}>
				<CardHeader className="p-4 pb-2 sm:p-6 sm:pb-2">
					<Skeleton className="h-4 w-28 sm:h-5 sm:w-36" />
				</CardHeader>
				<CardContent className="p-4 pt-0 sm:p-6 sm:pt-0">
					<Skeleton className="h-[160px] w-full sm:h-[200px]" />
				</CardContent>
			</Card>
		);
	}

	// Transform data for the chart
	const chartData =
		data?.map((point) => ({
			date: new Date(point.date).toLocaleDateString("en-US", { weekday: "short" }),
			exercisesCompleted: point.exercisesCompleted,
			score: point.totalScore,
		})) ?? [];

	const hasData = chartData.some((d) => d.exercisesCompleted > 0);

	return (
		<Card className={className}>
			<CardHeader className="p-4 pb-2 sm:p-6 sm:pb-2">
				<CardTitle className="flex items-center gap-2 text-sm font-medium sm:text-base">
					<CalendarDays className="h-3 w-3 sm:h-4 sm:w-4" />
					{title}
				</CardTitle>
			</CardHeader>
			<CardContent className="p-4 pt-0 sm:p-6 sm:pt-0">
				{!hasData ? (
					<div className="flex h-[160px] flex-col items-center justify-center text-center sm:h-[200px]">
						<p className="text-xs text-muted-foreground sm:text-sm">No activity this week yet</p>
						<p className="text-[10px] text-muted-foreground/70 sm:text-xs">
							Complete some exercises to see your progress
						</p>
					</div>
				) : (
					<ChartContainer config={chartConfig} className="h-[160px] w-full sm:h-[200px]">
						<AreaChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
							<defs>
								<linearGradient id="fillExercises" x1="0" y1="0" x2="0" y2="1">
									<stop offset="5%" stopColor="var(--color-exercisesCompleted)" stopOpacity={0.8} />
									<stop
										offset="95%"
										stopColor="var(--color-exercisesCompleted)"
										stopOpacity={0.1}
									/>
								</linearGradient>
							</defs>
							<CartesianGrid strokeDasharray="3 3" vertical={false} />
							<XAxis
								dataKey="date"
								tickLine={false}
								axisLine={false}
								tickMargin={8}
								fontSize={10}
								className="text-[10px] sm:text-xs"
							/>
							<YAxis
								tickLine={false}
								axisLine={false}
								tickMargin={4}
								fontSize={10}
								width={24}
								className="sm:w-[30px]"
							/>
							<ChartTooltip content={<ChartTooltipContent />} />
							<Area
								type="monotone"
								dataKey="exercisesCompleted"
								stroke="var(--color-exercisesCompleted)"
								fill="url(#fillExercises)"
								strokeWidth={2}
							/>
						</AreaChart>
					</ChartContainer>
				)}
			</CardContent>
		</Card>
	);
}

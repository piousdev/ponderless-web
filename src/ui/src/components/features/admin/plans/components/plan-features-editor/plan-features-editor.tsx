/**
 * PlanFeaturesEditor Component
 *
 * Editor for plan feature flags and limits
 */

import { X } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

/**
 * Mutable version of PlanFeatures for form state management
 */
export interface MutablePlanFeatures {
	dailyExerciseLimit: number | null;
	dailyRepetitionLimit: number | null;
	moduleAccess: string[] | "all";
	extendedModeEnabled: boolean;
	aiCoachEnabled: boolean;
	offlineModeEnabled: boolean;
	progressAnalytics: boolean;
	streakProtection: boolean;
	prioritySupport: boolean;
}

interface PlanFeaturesEditorProps {
	readonly value: MutablePlanFeatures;
	readonly onChange: (features: MutablePlanFeatures) => void;
	readonly disabled?: boolean;
}

const DEFAULT_FEATURES: MutablePlanFeatures = {
	dailyExerciseLimit: null,
	dailyRepetitionLimit: null,
	moduleAccess: "all",
	extendedModeEnabled: false,
	aiCoachEnabled: false,
	offlineModeEnabled: false,
	progressAnalytics: false,
	streakProtection: false,
	prioritySupport: false,
};

export function PlanFeaturesEditor({ value, onChange, disabled = false }: PlanFeaturesEditorProps) {
	const [newModule, setNewModule] = useState("");

	const handleLimitChange = (
		field: "dailyExerciseLimit" | "dailyRepetitionLimit",
		inputValue: string
	) => {
		const numValue = inputValue === "" ? null : Number.parseInt(inputValue, 10);
		onChange({
			...value,
			[field]: Number.isNaN(numValue) ? null : numValue,
		});
	};

	const handleBooleanChange = (field: keyof MutablePlanFeatures, checked: boolean) => {
		onChange({
			...value,
			[field]: checked,
		});
	};

	const handleModuleAccessToggle = (isAll: boolean) => {
		onChange({
			...value,
			moduleAccess: isAll ? "all" : [],
		});
	};

	const handleAddModule = () => {
		if (!newModule.trim() || value.moduleAccess === "all") return;

		const currentModules = Array.isArray(value.moduleAccess) ? value.moduleAccess : [];
		if (!currentModules.includes(newModule.trim())) {
			onChange({
				...value,
				moduleAccess: [...currentModules, newModule.trim()],
			});
		}
		setNewModule("");
	};

	const handleRemoveModule = (moduleToRemove: string) => {
		if (value.moduleAccess === "all") return;

		const currentModules = Array.isArray(value.moduleAccess) ? value.moduleAccess : [];
		onChange({
			...value,
			moduleAccess: currentModules.filter((m) => m !== moduleToRemove),
		});
	};

	return (
		<div className="space-y-6">
			{/* Limits Section */}
			<div className="space-y-4">
				<h4 className="text-sm font-medium">Limits</h4>
				<div className="grid grid-cols-2 gap-4">
					<div className="space-y-2">
						<Label htmlFor="dailyExerciseLimit">Daily Exercise Limit</Label>
						<Input
							id="dailyExerciseLimit"
							type="number"
							min="1"
							placeholder="Unlimited"
							value={value.dailyExerciseLimit ?? ""}
							onChange={(e) => handleLimitChange("dailyExerciseLimit", e.target.value)}
							disabled={disabled}
						/>
						<p className="text-xs text-muted-foreground">Leave empty for unlimited</p>
					</div>
					<div className="space-y-2">
						<Label htmlFor="dailyRepetitionLimit">Daily Repetition Limit</Label>
						<Input
							id="dailyRepetitionLimit"
							type="number"
							min="1"
							placeholder="Unlimited"
							value={value.dailyRepetitionLimit ?? ""}
							onChange={(e) => handleLimitChange("dailyRepetitionLimit", e.target.value)}
							disabled={disabled}
						/>
						<p className="text-xs text-muted-foreground">Leave empty for unlimited</p>
					</div>
				</div>
			</div>

			{/* Module Access Section */}
			<div className="space-y-4">
				<h4 className="text-sm font-medium">Module Access</h4>
				<div className="flex items-center gap-4">
					<div className="flex items-center gap-2">
						<Switch
							id="allModules"
							checked={value.moduleAccess === "all"}
							onCheckedChange={handleModuleAccessToggle}
							disabled={disabled}
						/>
						<Label htmlFor="allModules">Access to all modules</Label>
					</div>
				</div>

				{value.moduleAccess !== "all" && (
					<div className="space-y-3">
						<div className="flex gap-2">
							<Input
								placeholder="Add module slug..."
								value={newModule}
								onChange={(e) => setNewModule(e.target.value)}
								onKeyDown={(e) => {
									if (e.key === "Enter") {
										e.preventDefault();
										handleAddModule();
									}
								}}
								disabled={disabled}
							/>
							<Button
								type="button"
								variant="outline"
								size="sm"
								onClick={handleAddModule}
								disabled={disabled || !newModule.trim()}
							>
								Add
							</Button>
						</div>
						<div className="flex flex-wrap gap-2">
							{Array.isArray(value.moduleAccess) && value.moduleAccess.length > 0 ? (
								value.moduleAccess.map((module) => (
									<Badge key={module} variant="secondary" className="gap-1">
										{module}
										<button
											type="button"
											onClick={() => handleRemoveModule(module)}
											disabled={disabled}
											className="ml-1 hover:text-destructive"
										>
											<X className="h-3 w-3" />
										</button>
									</Badge>
								))
							) : (
								<p className="text-sm text-muted-foreground">
									No modules selected. Add module slugs to restrict access.
								</p>
							)}
						</div>
					</div>
				)}
			</div>

			{/* Feature Flags Section */}
			<div className="space-y-4">
				<h4 className="text-sm font-medium">Feature Flags</h4>
				<div className="grid gap-4">
					<div className="flex items-center justify-between rounded-lg border p-3">
						<div>
							<Label htmlFor="extendedModeEnabled" className="font-normal">
								Extended Mode
							</Label>
							<p className="text-xs text-muted-foreground">Enable extended exercise mode</p>
						</div>
						<Switch
							id="extendedModeEnabled"
							checked={value.extendedModeEnabled}
							onCheckedChange={(checked) => handleBooleanChange("extendedModeEnabled", checked)}
							disabled={disabled}
						/>
					</div>

					<div className="flex items-center justify-between rounded-lg border p-3">
						<div>
							<Label htmlFor="aiCoachEnabled" className="font-normal">
								AI Coach
							</Label>
							<p className="text-xs text-muted-foreground">Enable AI-powered coaching features</p>
						</div>
						<Switch
							id="aiCoachEnabled"
							checked={value.aiCoachEnabled}
							onCheckedChange={(checked) => handleBooleanChange("aiCoachEnabled", checked)}
							disabled={disabled}
						/>
					</div>

					<div className="flex items-center justify-between rounded-lg border p-3">
						<div>
							<Label htmlFor="offlineModeEnabled" className="font-normal">
								Offline Mode
							</Label>
							<p className="text-xs text-muted-foreground">Allow offline exercise access</p>
						</div>
						<Switch
							id="offlineModeEnabled"
							checked={value.offlineModeEnabled}
							onCheckedChange={(checked) => handleBooleanChange("offlineModeEnabled", checked)}
							disabled={disabled}
						/>
					</div>

					<div className="flex items-center justify-between rounded-lg border p-3">
						<div>
							<Label htmlFor="progressAnalytics" className="font-normal">
								Progress Analytics
							</Label>
							<p className="text-xs text-muted-foreground">
								Advanced progress tracking and insights
							</p>
						</div>
						<Switch
							id="progressAnalytics"
							checked={value.progressAnalytics}
							onCheckedChange={(checked) => handleBooleanChange("progressAnalytics", checked)}
							disabled={disabled}
						/>
					</div>

					<div className="flex items-center justify-between rounded-lg border p-3">
						<div>
							<Label htmlFor="streakProtection" className="font-normal">
								Streak Protection
							</Label>
							<p className="text-xs text-muted-foreground">
								Protect exercise streaks from being lost
							</p>
						</div>
						<Switch
							id="streakProtection"
							checked={value.streakProtection}
							onCheckedChange={(checked) => handleBooleanChange("streakProtection", checked)}
							disabled={disabled}
						/>
					</div>

					<div className="flex items-center justify-between rounded-lg border p-3">
						<div>
							<Label htmlFor="prioritySupport" className="font-normal">
								Priority Support
							</Label>
							<p className="text-xs text-muted-foreground">Access to priority customer support</p>
						</div>
						<Switch
							id="prioritySupport"
							checked={value.prioritySupport}
							onCheckedChange={(checked) => handleBooleanChange("prioritySupport", checked)}
							disabled={disabled}
						/>
					</div>
				</div>
			</div>
		</div>
	);
}

export { DEFAULT_FEATURES };

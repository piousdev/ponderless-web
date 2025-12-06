/**
 * SettingsList Component
 *
 * Displays settings grouped by category with edit functionality
 */

import { Check, Pencil, Settings as SettingsIcon, X } from "lucide-react";
import { useCallback, useState } from "react";
import { AdminEmptyState } from "@/components/features/admin";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { useOptimisticSettingUpdate, useSettings } from "../../hooks";
import type { Setting, SettingsListProps } from "../../settings.types";
import { SettingEditDialog } from "../setting-edit-dialog";

export function SettingsList(_props: SettingsListProps) {
	// State
	const [editDialogOpen, setEditDialogOpen] = useState(false);
	const [selectedSetting, setSelectedSetting] = useState<Setting | null>(null);

	// Data fetching
	const { data, isLoading } = useSettings();
	const { optimisticUpdate, isPending: isToggling } = useOptimisticSettingUpdate();

	// Handlers
	const handleEdit = useCallback((setting: Setting) => {
		setSelectedSetting(setting);
		setEditDialogOpen(true);
	}, []);

	const handleEditSuccess = useCallback(() => {
		setEditDialogOpen(false);
		setSelectedSetting(null);
	}, []);

	const handleBooleanToggle = useCallback(
		async (setting: Setting, checked: boolean) => {
			try {
				await optimisticUpdate(setting.key, checked);
			} catch {
				// Error toast is handled in the hook
			}
		},
		[optimisticUpdate]
	);

	// Format value for display
	const formatValue = (setting: Setting): string => {
		if (setting.value === null || setting.value === undefined) {
			return "null";
		}

		switch (setting.valueType) {
			case "boolean":
				return setting.value ? "true" : "false";
			case "json":
				return JSON.stringify(setting.value);
			case "number":
				return String(setting.value);
			default:
				return String(setting.value);
		}
	};

	// Get badge variant for value type
	const getTypeBadgeVariant = (
		type: string
	): "default" | "secondary" | "outline" | "destructive" => {
		switch (type) {
			case "boolean":
				return "default";
			case "number":
				return "secondary";
			case "json":
				return "outline";
			default:
				return "secondary";
		}
	};

	if (isLoading) {
		return (
			<div className="space-y-6">
				{[1, 2, 3].map((i) => (
					<Card key={i}>
						<CardHeader>
							<Skeleton className="h-5 w-32" />
							<Skeleton className="h-4 w-48" />
						</CardHeader>
						<CardContent className="space-y-4">
							{[1, 2, 3].map((j) => (
								<Skeleton key={j} className="h-16 w-full" />
							))}
						</CardContent>
					</Card>
				))}
			</div>
		);
	}

	const grouped = data?.grouped ?? {};
	const categories = Object.keys(grouped);

	if (categories.length === 0) {
		return (
			<AdminEmptyState
				icon={SettingsIcon}
				title="No settings found"
				description="No system settings have been configured yet."
			/>
		);
	}

	return (
		<>
			<div className="space-y-6">
				{categories.map((category) => (
					<Card key={category}>
						<CardHeader>
							<CardTitle className="capitalize">{category}</CardTitle>
							<CardDescription>
								{grouped[category]?.length ?? 0} setting
								{(grouped[category]?.length ?? 0) !== 1 ? "s" : ""} in this category
							</CardDescription>
						</CardHeader>
						<CardContent>
							<div className="divide-y">
								{grouped[category]?.map((setting) => (
									<div
										key={setting.key}
										className="flex items-center justify-between py-4 first:pt-0 last:pb-0"
									>
										<div className="space-y-1 flex-1 min-w-0">
											<div className="flex items-center gap-2">
												<span className="font-mono text-sm font-medium">{setting.key}</span>
												<Badge variant={getTypeBadgeVariant(setting.valueType)}>
													{setting.valueType}
												</Badge>
												{setting.isPublic && (
													<Badge variant="outline" className="text-xs">
														public
													</Badge>
												)}
											</div>
											{setting.description && (
												<p className="text-sm text-muted-foreground">{setting.description}</p>
											)}
											{setting.valueType !== "boolean" && (
												<p className="text-sm font-mono text-muted-foreground truncate max-w-md">
													{formatValue(setting)}
												</p>
											)}
										</div>

										<div className="flex items-center gap-2 ml-4">
											{setting.valueType === "boolean" ? (
												<div className="flex items-center gap-3">
													<span className="text-sm text-muted-foreground">
														{setting.value ? (
															<Check className="h-4 w-4 text-green-500" />
														) : (
															<X className="h-4 w-4 text-red-500" />
														)}
													</span>
													<Switch
														checked={Boolean(setting.value)}
														onCheckedChange={(checked) => handleBooleanToggle(setting, checked)}
														disabled={isToggling}
														aria-label={`Toggle ${setting.key}`}
													/>
												</div>
											) : (
												<Button variant="ghost" size="sm" onClick={() => handleEdit(setting)}>
													<Pencil className="h-4 w-4 mr-2" />
													Edit
												</Button>
											)}
										</div>
									</div>
								))}
							</div>
						</CardContent>
					</Card>
				))}
			</div>

			{/* Edit Dialog */}
			<SettingEditDialog
				setting={selectedSetting}
				open={editDialogOpen}
				onOpenChange={setEditDialogOpen}
				onSuccess={handleEditSuccess}
			/>
		</>
	);
}

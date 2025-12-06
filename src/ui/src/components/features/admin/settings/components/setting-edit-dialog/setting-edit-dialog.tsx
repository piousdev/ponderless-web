/**
 * SettingEditDialog Component
 *
 * Dialog for editing a setting value
 */

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import {
	Form,
	FormControl,
	FormDescription,
	FormField,
	FormItem,
	FormLabel,
	FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useUpdateSetting } from "../../hooks";
import type { SettingEditDialogProps } from "../../settings.types";

// Dynamic form schema based on value type
const formSchema = z.object({
	value: z.unknown(),
	description: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

export function SettingEditDialog({
	setting,
	open,
	onOpenChange,
	onSuccess,
}: SettingEditDialogProps) {
	const updateMutation = useUpdateSetting();
	const [jsonError, setJsonError] = useState<string | null>(null);

	const form = useForm<FormValues>({
		resolver: zodResolver(formSchema),
		defaultValues: {
			value: "",
			description: "",
		},
	});

	// Reset form when dialog opens or setting changes
	useEffect(() => {
		if (open && setting) {
			let displayValue: string;

			if (setting.valueType === "json") {
				displayValue = JSON.stringify(setting.value, null, 2);
			} else if (setting.valueType === "boolean") {
				displayValue = String(setting.value);
			} else {
				displayValue = String(setting.value ?? "");
			}

			form.reset({
				value: displayValue,
				description: setting.description ?? "",
			});
			setJsonError(null);
		}
	}, [open, setting, form]);

	const onSubmit = async (values: FormValues) => {
		if (!setting) return;

		let parsedValue: unknown = values.value;

		// Parse value based on type
		try {
			switch (setting.valueType) {
				case "number":
					parsedValue = Number(values.value);
					if (Number.isNaN(parsedValue)) {
						toast.error("Invalid number", { description: "Please enter a valid number." });
						return;
					}
					break;
				case "boolean":
					parsedValue = values.value === "true" || values.value === true;
					break;
				case "json":
					parsedValue = JSON.parse(String(values.value));
					break;
				default:
					parsedValue = String(values.value);
			}
		} catch {
			toast.error("Invalid JSON", { description: "Please enter valid JSON." });
			return;
		}

		try {
			await updateMutation.mutateAsync({
				key: setting.key,
				data: {
					value: parsedValue,
					description: values.description || undefined,
				},
			});
			toast.success("Setting updated", {
				description: `${setting.key} has been updated successfully.`,
			});
			onSuccess?.();
		} catch (error) {
			toast.error("Failed to update", {
				description:
					error instanceof Error ? error.message : "An error occurred. Please try again.",
			});
		}
	};

	const validateJson = (value: string) => {
		if (setting?.valueType !== "json") return;
		try {
			JSON.parse(value);
			setJsonError(null);
		} catch {
			setJsonError("Invalid JSON format");
		}
	};

	const renderValueInput = () => {
		if (!setting) return null;

		switch (setting.valueType) {
			case "boolean":
				return (
					<FormField
						control={form.control}
						name="value"
						render={({ field }) => (
							<FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
								<div className="space-y-0.5">
									<FormLabel className="text-base">Value</FormLabel>
									<FormDescription>Toggle this setting on or off.</FormDescription>
								</div>
								<FormControl>
									<Switch
										checked={field.value === "true" || field.value === true}
										onCheckedChange={(checked) => field.onChange(String(checked))}
									/>
								</FormControl>
							</FormItem>
						)}
					/>
				);

			case "number":
				return (
					<FormField
						control={form.control}
						name="value"
						render={({ field }) => (
							<FormItem>
								<FormLabel>Value</FormLabel>
								<FormControl>
									<Input
										type="number"
										{...field}
										value={String(field.value ?? "")}
										onChange={(e) => field.onChange(e.target.value)}
									/>
								</FormControl>
								<FormMessage />
							</FormItem>
						)}
					/>
				);

			case "json":
				return (
					<FormField
						control={form.control}
						name="value"
						render={({ field }) => (
							<FormItem>
								<FormLabel>Value (JSON)</FormLabel>
								<FormControl>
									<Textarea
										className="font-mono text-sm min-h-[150px]"
										{...field}
										value={String(field.value ?? "")}
										onChange={(e) => {
											field.onChange(e.target.value);
											validateJson(e.target.value);
										}}
									/>
								</FormControl>
								{jsonError && <p className="text-sm text-destructive">{jsonError}</p>}
								<FormDescription>Enter valid JSON.</FormDescription>
								<FormMessage />
							</FormItem>
						)}
					/>
				);

			default:
				return (
					<FormField
						control={form.control}
						name="value"
						render={({ field }) => (
							<FormItem>
								<FormLabel>Value</FormLabel>
								<FormControl>
									<Input
										{...field}
										value={String(field.value ?? "")}
										onChange={(e) => field.onChange(e.target.value)}
									/>
								</FormControl>
								<FormMessage />
							</FormItem>
						)}
					/>
				);
		}
	};

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="max-w-lg">
				<DialogHeader>
					<DialogTitle>Edit Setting</DialogTitle>
					<DialogDescription>Update the value for {setting?.key}</DialogDescription>
				</DialogHeader>

				{setting && (
					<div className="space-y-2 rounded-lg border bg-muted/50 p-3">
						<div className="flex justify-between text-sm">
							<span className="text-muted-foreground">Key:</span>
							<span className="font-mono">{setting.key}</span>
						</div>
						<div className="flex justify-between text-sm">
							<span className="text-muted-foreground">Type:</span>
							<span className="font-mono">{setting.valueType}</span>
						</div>
						<div className="flex justify-between text-sm">
							<span className="text-muted-foreground">Category:</span>
							<span>{setting.category}</span>
						</div>
					</div>
				)}

				<Form {...form}>
					<form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
						{renderValueInput()}

						<FormField
							control={form.control}
							name="description"
							render={({ field }) => (
								<FormItem>
									<FormLabel>Description</FormLabel>
									<FormControl>
										<Textarea
											placeholder="Optional description for this setting..."
											className="resize-none"
											{...field}
											value={String(field.value ?? "")}
										/>
									</FormControl>
									<FormMessage />
								</FormItem>
							)}
						/>

						<DialogFooter>
							<Button
								type="button"
								variant="outline"
								onClick={() => onOpenChange(false)}
								disabled={updateMutation.isPending}
							>
								Cancel
							</Button>
							<Button type="submit" disabled={updateMutation.isPending || !!jsonError}>
								{updateMutation.isPending ? "Saving..." : "Save Changes"}
							</Button>
						</DialogFooter>
					</form>
				</Form>
			</DialogContent>
		</Dialog>
	);
}

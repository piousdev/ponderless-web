/**
 * FeatureFlagFormDialog Component
 *
 * Dialog for creating and editing feature flags
 */

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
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
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import type { FeatureFlagFormDialogProps } from "../../feature-flags.types";
import { useCreateFeatureFlag, useUpdateFeatureFlag } from "../../hooks";

// Form validation schema
const formSchema = z.object({
	key: z
		.string()
		.min(1, "Key is required")
		.max(100, "Key must be 100 characters or less")
		.regex(
			/^[a-z][a-z0-9_]*$/,
			"Key must start with lowercase letter, contain only lowercase letters, numbers, and underscores"
		),
	name: z.string().min(1, "Name is required").max(100, "Name must be 100 characters or less"),
	description: z.string().max(500, "Description must be 500 characters or less").optional(),
	enabled: z.boolean(),
	percentage: z.number().min(0).max(100).optional(),
	userIds: z.string().optional(),
	subscriptionPlans: z.string().optional(),
	countries: z.string().optional(),
	startAt: z.string().optional(),
	endAt: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

export function FeatureFlagFormDialog({
	flag,
	open,
	onOpenChange,
	onSuccess,
}: FeatureFlagFormDialogProps) {
	const isEditing = !!flag;

	const createMutation = useCreateFeatureFlag();
	const updateMutation = useUpdateFeatureFlag();

	const form = useForm<FormValues>({
		resolver: zodResolver(formSchema),
		defaultValues: {
			key: "",
			name: "",
			description: "",
			enabled: false,
			percentage: undefined,
			userIds: "",
			subscriptionPlans: "",
			countries: "",
			startAt: "",
			endAt: "",
		},
	});

	// Reset form when dialog opens or flag changes
	useEffect(() => {
		if (open) {
			if (flag) {
				form.reset({
					key: flag.key,
					name: flag.name,
					description: flag.description ?? "",
					enabled: flag.enabled,
					percentage: flag.targetingRules?.percentage,
					userIds: flag.targetingRules?.userIds?.join(", ") ?? "",
					subscriptionPlans: flag.targetingRules?.subscriptionPlans?.join(", ") ?? "",
					countries: flag.targetingRules?.countries?.join(", ") ?? "",
					startAt: flag.startAt ? new Date(flag.startAt).toISOString().slice(0, 16) : "",
					endAt: flag.endAt ? new Date(flag.endAt).toISOString().slice(0, 16) : "",
				});
			} else {
				form.reset({
					key: "",
					name: "",
					description: "",
					enabled: false,
					percentage: undefined,
					userIds: "",
					subscriptionPlans: "",
					countries: "",
					startAt: "",
					endAt: "",
				});
			}
		}
	}, [open, flag, form]);

	const onSubmit = async (values: FormValues) => {
		// Parse comma-separated values
		const parseList = (str: string | undefined): string[] | undefined => {
			if (!str?.trim()) return undefined;
			return str
				.split(",")
				.map((s) => s.trim())
				.filter(Boolean);
		};

		const targetingRules = {
			percentage: values.percentage,
			userIds: parseList(values.userIds),
			subscriptionPlans: parseList(values.subscriptionPlans),
			countries: parseList(values.countries),
		};

		// Only include targeting rules if any are set
		const hasTargeting =
			targetingRules.percentage !== undefined ||
			targetingRules.userIds ||
			targetingRules.subscriptionPlans ||
			targetingRules.countries;

		const data = {
			key: values.key,
			name: values.name,
			description: values.description || undefined,
			enabled: values.enabled,
			targetingRules: hasTargeting ? targetingRules : undefined,
			startAt: values.startAt || undefined,
			endAt: values.endAt || undefined,
		};

		try {
			if (isEditing) {
				await updateMutation.mutateAsync({
					key: flag.key,
					data: {
						name: data.name,
						description: data.description,
						enabled: data.enabled,
						...(data.targetingRules !== undefined && { targetingRules: data.targetingRules }),
						...(data.startAt !== undefined && { startAt: data.startAt }),
						...(data.endAt !== undefined && { endAt: data.endAt }),
					},
				});
				toast.success("Feature flag updated", {
					description: `${data.name} has been updated successfully.`,
				});
			} else {
				await createMutation.mutateAsync(data);
				toast.success("Feature flag created", {
					description: `${data.name} has been created successfully.`,
				});
			}
			onSuccess?.();
		} catch (error) {
			toast.error(isEditing ? "Failed to update" : "Failed to create", {
				description:
					error instanceof Error ? error.message : "An error occurred. Please try again.",
			});
		}
	};

	const isPending = createMutation.isPending || updateMutation.isPending;

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
				<DialogHeader>
					<DialogTitle>{isEditing ? "Edit Feature Flag" : "Create Feature Flag"}</DialogTitle>
					<DialogDescription>
						{isEditing
							? "Update the feature flag configuration."
							: "Create a new feature flag to control feature rollouts."}
					</DialogDescription>
				</DialogHeader>

				<Form {...form}>
					<form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
						<Tabs defaultValue="general" className="w-full">
							<TabsList className="grid w-full grid-cols-3">
								<TabsTrigger value="general">General</TabsTrigger>
								<TabsTrigger value="targeting">Targeting</TabsTrigger>
								<TabsTrigger value="schedule">Schedule</TabsTrigger>
							</TabsList>

							<TabsContent value="general" className="space-y-4 mt-4">
								<FormField
									control={form.control}
									name="key"
									render={({ field }) => (
										<FormItem>
											<FormLabel>Key</FormLabel>
											<FormControl>
												<Input placeholder="feature_key" {...field} disabled={isEditing} />
											</FormControl>
											<FormDescription>
												Unique identifier for the flag. Use snake_case.
											</FormDescription>
											<FormMessage />
										</FormItem>
									)}
								/>

								<FormField
									control={form.control}
									name="name"
									render={({ field }) => (
										<FormItem>
											<FormLabel>Name</FormLabel>
											<FormControl>
												<Input placeholder="Feature Name" {...field} />
											</FormControl>
											<FormDescription>Human-readable name for the flag.</FormDescription>
											<FormMessage />
										</FormItem>
									)}
								/>

								<FormField
									control={form.control}
									name="description"
									render={({ field }) => (
										<FormItem>
											<FormLabel>Description</FormLabel>
											<FormControl>
												<Textarea
													placeholder="Describe what this flag controls..."
													className="resize-none"
													{...field}
												/>
											</FormControl>
											<FormMessage />
										</FormItem>
									)}
								/>

								<FormField
									control={form.control}
									name="enabled"
									render={({ field }) => (
										<FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
											<div className="space-y-0.5">
												<FormLabel className="text-base">Enabled</FormLabel>
												<FormDescription>Turn this flag on or off globally.</FormDescription>
											</div>
											<FormControl>
												<Switch checked={field.value} onCheckedChange={field.onChange} />
											</FormControl>
										</FormItem>
									)}
								/>
							</TabsContent>

							<TabsContent value="targeting" className="space-y-4 mt-4">
								<FormField
									control={form.control}
									name="percentage"
									render={({ field }) => (
										<FormItem>
											<FormLabel>Rollout Percentage</FormLabel>
											<FormControl>
												<div className="space-y-2">
													<Slider
														min={0}
														max={100}
														step={1}
														value={[field.value ?? 100]}
														onValueChange={([value]) => field.onChange(value)}
													/>
													<div className="text-sm text-muted-foreground text-center">
														{field.value ?? 100}% of users
													</div>
												</div>
											</FormControl>
											<FormDescription>
												Percentage of users who will see this feature.
											</FormDescription>
											<FormMessage />
										</FormItem>
									)}
								/>

								<FormField
									control={form.control}
									name="userIds"
									render={({ field }) => (
										<FormItem>
											<FormLabel>User IDs</FormLabel>
											<FormControl>
												<Textarea
													placeholder="user-id-1, user-id-2, user-id-3"
													className="resize-none"
													{...field}
												/>
											</FormControl>
											<FormDescription>
												Comma-separated list of user IDs to enable for.
											</FormDescription>
											<FormMessage />
										</FormItem>
									)}
								/>

								<FormField
									control={form.control}
									name="subscriptionPlans"
									render={({ field }) => (
										<FormItem>
											<FormLabel>Subscription Plans</FormLabel>
											<FormControl>
												<Input placeholder="pro, enterprise" {...field} />
											</FormControl>
											<FormDescription>Comma-separated list of subscription plans.</FormDescription>
											<FormMessage />
										</FormItem>
									)}
								/>

								<FormField
									control={form.control}
									name="countries"
									render={({ field }) => (
										<FormItem>
											<FormLabel>Countries</FormLabel>
											<FormControl>
												<Input placeholder="US, UK, CA" {...field} />
											</FormControl>
											<FormDescription>Comma-separated list of country codes.</FormDescription>
											<FormMessage />
										</FormItem>
									)}
								/>
							</TabsContent>

							<TabsContent value="schedule" className="space-y-4 mt-4">
								<FormField
									control={form.control}
									name="startAt"
									render={({ field }) => (
										<FormItem>
											<FormLabel>Start Date</FormLabel>
											<FormControl>
												<Input type="datetime-local" {...field} />
											</FormControl>
											<FormDescription>When this flag should become active.</FormDescription>
											<FormMessage />
										</FormItem>
									)}
								/>

								<FormField
									control={form.control}
									name="endAt"
									render={({ field }) => (
										<FormItem>
											<FormLabel>End Date</FormLabel>
											<FormControl>
												<Input type="datetime-local" {...field} />
											</FormControl>
											<FormDescription>
												When this flag should automatically disable.
											</FormDescription>
											<FormMessage />
										</FormItem>
									)}
								/>
							</TabsContent>
						</Tabs>

						<DialogFooter>
							<Button
								type="button"
								variant="outline"
								onClick={() => onOpenChange(false)}
								disabled={isPending}
							>
								Cancel
							</Button>
							<Button type="submit" disabled={isPending}>
								{isPending
									? isEditing
										? "Saving..."
										: "Creating..."
									: isEditing
										? "Save Changes"
										: "Create Flag"}
							</Button>
						</DialogFooter>
					</form>
				</Form>
			</DialogContent>
		</Dialog>
	);
}

/**
 * PlanEditDialog Component
 *
 * Dialog for editing an existing subscription plan
 */

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Badge } from "@/components/ui/badge";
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
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useUpdatePlan } from "../../hooks";
import type { PlanEditDialogProps, PlanFeatures } from "../../plans.types";
import {
	DEFAULT_FEATURES,
	type MutablePlanFeatures,
	PlanFeaturesEditor,
} from "../plan-features-editor";

/**
 * Convert readonly PlanFeatures to mutable for form state
 */
function toMutableFeatures(features: PlanFeatures): MutablePlanFeatures {
	return {
		...features,
		moduleAccess: features.moduleAccess === "all" ? "all" : [...features.moduleAccess],
	};
}

const PlanFeaturesSchema = z.object({
	dailyExerciseLimit: z.number().int().positive().nullable(),
	dailyRepetitionLimit: z.number().int().positive().nullable(),
	moduleAccess: z.union([z.array(z.string()), z.literal("all")]),
	extendedModeEnabled: z.boolean(),
	aiCoachEnabled: z.boolean(),
	offlineModeEnabled: z.boolean(),
	progressAnalytics: z.boolean(),
	streakProtection: z.boolean(),
	prioritySupport: z.boolean(),
});

const formSchema = z.object({
	name: z.string().min(1, "Name is required").max(100),
	description: z.string().optional(),
	priceCents: z.number().int().min(0, "Price must be 0 or greater"),
	currency: z.string().length(3, "Currency must be 3 characters"),
	interval: z.enum(["monthly", "yearly"]),
	intervalCount: z.number().int().min(1).max(12),
	trialDays: z.number().int().min(0).max(365),
	features: PlanFeaturesSchema,
	creemProductId: z.string().optional(),
	creemPriceId: z.string().optional(),
	active: z.boolean(),
	displayOrder: z.number().int().min(0),
	highlighted: z.boolean(),
});

type FormValues = z.infer<typeof formSchema>;

export function PlanEditDialog({ plan, open, onOpenChange, onSuccess }: PlanEditDialogProps) {
	const updateMutation = useUpdatePlan();

	const form = useForm<FormValues>({
		resolver: zodResolver(formSchema),
		defaultValues: {
			name: "",
			description: "",
			priceCents: 0,
			currency: "EUR",
			interval: "monthly",
			intervalCount: 1,
			trialDays: 0,
			features: DEFAULT_FEATURES,
			creemProductId: "",
			creemPriceId: "",
			active: true,
			displayOrder: 0,
			highlighted: false,
		},
	});

	// Reset form when plan changes
	useEffect(() => {
		if (plan && open) {
			form.reset({
				name: plan.name,
				description: plan.description ?? "",
				priceCents: plan.priceCents,
				currency: plan.currency,
				interval: plan.interval,
				intervalCount: plan.intervalCount,
				trialDays: plan.trialDays,
				features: toMutableFeatures(plan.features),
				creemProductId: plan.creemProductId ?? "",
				creemPriceId: plan.creemPriceId ?? "",
				active: plan.active,
				displayOrder: plan.displayOrder,
				highlighted: plan.highlighted,
			});
		}
	}, [plan, open, form]);

	const onSubmit = async (values: FormValues) => {
		if (!plan) return;

		try {
			await updateMutation.mutateAsync({
				id: plan.id,
				data: {
					...values,
					description: values.description || undefined,
					creemProductId: values.creemProductId || undefined,
					creemPriceId: values.creemPriceId || undefined,
				},
			});
			onOpenChange(false);
			onSuccess?.();
		} catch {
			// Error is handled by the mutation
		}
	};

	if (!plan) return null;

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
				<DialogHeader>
					<DialogTitle className="flex items-center gap-2">
						Edit Plan
						<Badge variant="outline" className="font-mono text-xs">
							{plan.slug}
						</Badge>
					</DialogTitle>
					<DialogDescription>Update plan details, pricing, and features</DialogDescription>
				</DialogHeader>

				{plan.subscriberCount > 0 && (
					<div className="rounded-lg border border-yellow-200 bg-yellow-50 p-3 text-sm text-yellow-800 dark:border-yellow-800 dark:bg-yellow-950 dark:text-yellow-200">
						This plan has {plan.subscriberCount} active subscriber
						{plan.subscriberCount > 1 ? "s" : ""}. Changes will affect their subscription.
					</div>
				)}

				<Form {...form}>
					<form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
						<Tabs defaultValue="basic" className="w-full">
							<TabsList className="grid w-full grid-cols-3">
								<TabsTrigger value="basic">Basic Info</TabsTrigger>
								<TabsTrigger value="pricing">Pricing</TabsTrigger>
								<TabsTrigger value="features">Features</TabsTrigger>
							</TabsList>

							<TabsContent value="basic" className="space-y-4 mt-4">
								<FormField
									control={form.control}
									name="name"
									render={({ field }) => (
										<FormItem>
											<FormLabel>Name</FormLabel>
											<FormControl>
												<Input placeholder="Pro Plan" {...field} />
											</FormControl>
											<FormMessage />
										</FormItem>
									)}
								/>

								<div className="rounded-lg border bg-muted/50 p-3">
									<div className="flex justify-between text-sm">
										<span className="text-muted-foreground">Slug:</span>
										<span className="font-mono">{plan.slug}</span>
									</div>
									<p className="text-xs text-muted-foreground mt-1">
										Slug cannot be changed after creation
									</p>
								</div>

								<FormField
									control={form.control}
									name="description"
									render={({ field }) => (
										<FormItem>
											<FormLabel>Description</FormLabel>
											<FormControl>
												<Textarea
													placeholder="Best for power users who want unlimited access..."
													className="resize-none"
													{...field}
												/>
											</FormControl>
											<FormMessage />
										</FormItem>
									)}
								/>

								<div className="grid grid-cols-2 gap-4">
									<FormField
										control={form.control}
										name="displayOrder"
										render={({ field }) => (
											<FormItem>
												<FormLabel>Display Order</FormLabel>
												<FormControl>
													<Input
														type="number"
														min="0"
														value={field.value}
														onChange={(e) =>
															field.onChange(
																e.target.value === "" ? 0 : Number.parseInt(e.target.value, 10)
															)
														}
														onBlur={field.onBlur}
														name={field.name}
														ref={field.ref}
													/>
												</FormControl>
												<FormDescription>Lower numbers appear first</FormDescription>
												<FormMessage />
											</FormItem>
										)}
									/>

									<div className="space-y-4">
										<FormField
											control={form.control}
											name="active"
											render={({ field }) => (
												<FormItem className="flex items-center justify-between rounded-lg border p-3">
													<div>
														<FormLabel className="font-normal">Active</FormLabel>
													</div>
													<FormControl>
														<Switch checked={field.value} onCheckedChange={field.onChange} />
													</FormControl>
												</FormItem>
											)}
										/>

										<FormField
											control={form.control}
											name="highlighted"
											render={({ field }) => (
												<FormItem className="flex items-center justify-between rounded-lg border p-3">
													<div>
														<FormLabel className="font-normal">Featured</FormLabel>
													</div>
													<FormControl>
														<Switch checked={field.value} onCheckedChange={field.onChange} />
													</FormControl>
												</FormItem>
											)}
										/>
									</div>
								</div>
							</TabsContent>

							<TabsContent value="pricing" className="space-y-4 mt-4">
								<div className="grid grid-cols-2 gap-4">
									<FormField
										control={form.control}
										name="priceCents"
										render={({ field }) => (
											<FormItem>
												<FormLabel>Price (in cents)</FormLabel>
												<FormControl>
													<Input
														type="number"
														min="0"
														placeholder="999"
														value={field.value}
														onChange={(e) =>
															field.onChange(
																e.target.value === "" ? 0 : Number.parseInt(e.target.value, 10)
															)
														}
														onBlur={field.onBlur}
														name={field.name}
														ref={field.ref}
													/>
												</FormControl>
												<FormDescription>e.g., 999 = $9.99</FormDescription>
												<FormMessage />
											</FormItem>
										)}
									/>

									<FormField
										control={form.control}
										name="currency"
										render={({ field }) => (
											<FormItem>
												<FormLabel>Currency</FormLabel>
												<FormControl>
													<Input
														placeholder="EUR"
														maxLength={3}
														{...field}
														onChange={(e) => field.onChange(e.target.value.toUpperCase())}
													/>
												</FormControl>
												<FormDescription>3-letter ISO code</FormDescription>
												<FormMessage />
											</FormItem>
										)}
									/>
								</div>

								<div className="grid grid-cols-2 gap-4">
									<FormField
										control={form.control}
										name="interval"
										render={({ field }) => (
											<FormItem>
												<FormLabel>Billing Interval</FormLabel>
												<Select onValueChange={field.onChange} value={field.value}>
													<FormControl>
														<SelectTrigger>
															<SelectValue placeholder="Select interval" />
														</SelectTrigger>
													</FormControl>
													<SelectContent>
														<SelectItem value="monthly">Monthly</SelectItem>
														<SelectItem value="yearly">Yearly</SelectItem>
													</SelectContent>
												</Select>
												<FormMessage />
											</FormItem>
										)}
									/>

									<FormField
										control={form.control}
										name="intervalCount"
										render={({ field }) => (
											<FormItem>
												<FormLabel>Interval Count</FormLabel>
												<FormControl>
													<Input
														type="number"
														min="1"
														max="12"
														value={field.value}
														onChange={(e) =>
															field.onChange(
																e.target.value === "" ? 1 : Number.parseInt(e.target.value, 10)
															)
														}
														onBlur={field.onBlur}
														name={field.name}
														ref={field.ref}
													/>
												</FormControl>
												<FormDescription>e.g., 3 months, 1 year</FormDescription>
												<FormMessage />
											</FormItem>
										)}
									/>
								</div>

								<FormField
									control={form.control}
									name="trialDays"
									render={({ field }) => (
										<FormItem>
											<FormLabel>Trial Period (days)</FormLabel>
											<FormControl>
												<Input
													type="number"
													min="0"
													max="365"
													placeholder="0"
													value={field.value}
													onChange={(e) =>
														field.onChange(
															e.target.value === "" ? 0 : Number.parseInt(e.target.value, 10)
														)
													}
													onBlur={field.onBlur}
													name={field.name}
													ref={field.ref}
												/>
											</FormControl>
											<FormDescription>Set to 0 for no trial period</FormDescription>
											<FormMessage />
										</FormItem>
									)}
								/>

								<div className="pt-4 border-t space-y-4">
									<h4 className="text-sm font-medium">Payment Provider IDs</h4>
									<FormField
										control={form.control}
										name="creemProductId"
										render={({ field }) => (
											<FormItem>
												<FormLabel>Creem Product ID</FormLabel>
												<FormControl>
													<Input placeholder="prod_..." {...field} />
												</FormControl>
												<FormMessage />
											</FormItem>
										)}
									/>

									<FormField
										control={form.control}
										name="creemPriceId"
										render={({ field }) => (
											<FormItem>
												<FormLabel>Creem Price ID</FormLabel>
												<FormControl>
													<Input placeholder="price_..." {...field} />
												</FormControl>
												<FormMessage />
											</FormItem>
										)}
									/>
								</div>
							</TabsContent>

							<TabsContent value="features" className="mt-4">
								<FormField
									control={form.control}
									name="features"
									render={({ field }) => (
										<FormItem>
											<FormControl>
												<PlanFeaturesEditor
													value={field.value ?? DEFAULT_FEATURES}
													onChange={field.onChange}
													disabled={updateMutation.isPending}
												/>
											</FormControl>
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
								disabled={updateMutation.isPending}
							>
								Cancel
							</Button>
							<Button type="submit" disabled={updateMutation.isPending}>
								{updateMutation.isPending ? "Saving..." : "Save Changes"}
							</Button>
						</DialogFooter>
					</form>
				</Form>
			</DialogContent>
		</Dialog>
	);
}

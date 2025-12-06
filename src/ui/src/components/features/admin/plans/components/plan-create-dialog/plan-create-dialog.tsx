/**
 * PlanCreateDialog Component
 *
 * Dialog for creating a new subscription plan
 */

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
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
import { useCreatePlan } from "../../hooks";
import type { PlanCreateDialogProps } from "../../plans.types";
import { DEFAULT_FEATURES, PlanFeaturesEditor } from "../plan-features-editor";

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
	slug: z
		.string()
		.min(1, "Slug is required")
		.max(50)
		.regex(/^[a-z0-9-]+$/, "Slug must be lowercase alphanumeric with hyphens only"),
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

const defaultValues: FormValues = {
	name: "",
	slug: "",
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
};

export function PlanCreateDialog({ open, onOpenChange, onSuccess }: PlanCreateDialogProps) {
	const createMutation = useCreatePlan();

	const form = useForm<FormValues>({
		resolver: zodResolver(formSchema),
		defaultValues,
	});

	const handleOpenChange = (newOpen: boolean) => {
		if (!newOpen) {
			form.reset(defaultValues);
		}
		onOpenChange(newOpen);
	};

	const onSubmit = async (values: FormValues) => {
		try {
			await createMutation.mutateAsync({
				...values,
				description: values.description || undefined,
				creemProductId: values.creemProductId || undefined,
				creemPriceId: values.creemPriceId || undefined,
			});
			handleOpenChange(false);
			onSuccess?.();
		} catch {
			// Error is handled by the mutation
		}
	};

	// Auto-generate slug from name
	const handleNameChange = (name: string) => {
		form.setValue("name", name);
		// Only auto-generate slug if it hasn't been manually edited
		const currentSlug = form.getValues("slug");
		if (!currentSlug || currentSlug === generateSlug(form.getValues("name"))) {
			form.setValue("slug", generateSlug(name));
		}
	};

	return (
		<Dialog open={open} onOpenChange={handleOpenChange}>
			<DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
				<DialogHeader>
					<DialogTitle>Create Plan</DialogTitle>
					<DialogDescription>
						Create a new subscription plan with pricing and features
					</DialogDescription>
				</DialogHeader>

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
												<Input
													placeholder="Pro Plan"
													{...field}
													onChange={(e) => handleNameChange(e.target.value)}
												/>
											</FormControl>
											<FormMessage />
										</FormItem>
									)}
								/>

								<FormField
									control={form.control}
									name="slug"
									render={({ field }) => (
										<FormItem>
											<FormLabel>Slug</FormLabel>
											<FormControl>
												<Input placeholder="pro-plan" {...field} />
											</FormControl>
											<FormDescription>
												URL-friendly identifier (lowercase, hyphens only)
											</FormDescription>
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
												<Select onValueChange={field.onChange} defaultValue={field.value}>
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
													disabled={createMutation.isPending}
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
								onClick={() => handleOpenChange(false)}
								disabled={createMutation.isPending}
							>
								Cancel
							</Button>
							<Button type="submit" disabled={createMutation.isPending}>
								{createMutation.isPending ? "Creating..." : "Create Plan"}
							</Button>
						</DialogFooter>
					</form>
				</Form>
			</DialogContent>
		</Dialog>
	);
}

function generateSlug(name: string): string {
	return name
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/^-|-$/g, "");
}

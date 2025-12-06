/**
 * ModuleFormDialog Component
 *
 * Dialog for creating and editing modules.
 */

import { Loader2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useCreateModule, useUpdateModule } from "../../hooks";
import type {
	CreateModuleData,
	Module,
	PipelinePhase,
	UpdateModuleData,
} from "../../modules.types";

interface ModuleFormDialogProps {
	readonly open: boolean;
	readonly onOpenChange: (open: boolean) => void;
	readonly module?: Module | null;
	readonly onSuccess?: () => void;
}

interface FormState {
	name: string;
	slug: string;
	description: string;
	shortDescription: string;
	icon: string;
	color: string;
	pipelinePhase: PipelinePhase;
	estimatedDurationMinutes: number;
	displayOrder: number;
	requiresSubscription: boolean;
}

const initialFormState: FormState = {
	name: "",
	slug: "",
	description: "",
	shortDescription: "",
	icon: "",
	color: "#3b82f6",
	pipelinePhase: "generation",
	estimatedDurationMinutes: 2,
	displayOrder: 0,
	requiresSubscription: false,
};

/**
 * Generate slug from name
 */
function generateSlug(name: string): string {
	return name
		.toLowerCase()
		.replace(/[^a-z0-9\s-]/g, "")
		.replace(/\s+/g, "-")
		.replace(/-+/g, "-")
		.trim();
}

export function ModuleFormDialog({ open, onOpenChange, module, onSuccess }: ModuleFormDialogProps) {
	const isEditing = !!module;
	const [form, setForm] = useState<FormState>(initialFormState);
	const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});

	const createMutation = useCreateModule();
	const updateMutation = useUpdateModule();

	const isPending = createMutation.isPending || updateMutation.isPending;

	// Reset form when dialog opens/closes or module changes
	useEffect(() => {
		if (open && module) {
			setForm({
				name: module.name,
				slug: module.slug,
				description: module.description,
				shortDescription: module.shortDescription || "",
				icon: module.icon || "",
				color: module.color || "#3b82f6",
				pipelinePhase: module.pipelinePhase,
				estimatedDurationMinutes: module.estimatedDurationMinutes,
				displayOrder: module.displayOrder,
				requiresSubscription: module.requiresSubscription,
			});
		} else if (open) {
			setForm(initialFormState);
		}
		setErrors({});
	}, [open, module]);

	// Auto-generate slug from name (only for new modules)
	const handleNameChange = useCallback(
		(value: string) => {
			setForm((prev) => ({
				...prev,
				name: value,
				slug: isEditing ? prev.slug : generateSlug(value),
			}));
		},
		[isEditing]
	);

	const handleChange = useCallback(
		<K extends keyof FormState>(field: K, value: FormState[K]) => {
			setForm((prev) => ({ ...prev, [field]: value }));
			if (errors[field]) {
				setErrors((prev) => ({ ...prev, [field]: undefined }));
			}
		},
		[errors]
	);

	const validate = useCallback((): boolean => {
		const newErrors: Partial<Record<keyof FormState, string>> = {};

		if (!form.name.trim()) {
			newErrors.name = "Name is required";
		}
		if (!form.slug.trim()) {
			newErrors.slug = "Slug is required";
		} else if (!/^[a-z0-9-]+$/.test(form.slug)) {
			newErrors.slug = "Slug must be lowercase alphanumeric with hyphens";
		}
		if (!form.description.trim()) {
			newErrors.description = "Description is required";
		}
		if (form.color && !/^#[0-9A-Fa-f]{6}$/.test(form.color)) {
			newErrors.color = "Color must be a valid hex color (e.g., #3b82f6)";
		}

		setErrors(newErrors);
		return Object.keys(newErrors).length === 0;
	}, [form]);

	const handleSubmit = useCallback(() => {
		if (!validate()) return;

		if (isEditing && module) {
			const updateData: UpdateModuleData = {
				name: form.name,
				slug: form.slug,
				description: form.description,
				shortDescription: form.shortDescription || undefined,
				icon: form.icon || undefined,
				color: form.color || undefined,
				pipelinePhase: form.pipelinePhase,
				estimatedDurationMinutes: form.estimatedDurationMinutes,
				displayOrder: form.displayOrder,
				requiresSubscription: form.requiresSubscription,
			};

			updateMutation.mutate(
				{ moduleId: module.id, data: updateData },
				{
					onSuccess: () => {
						onOpenChange(false);
						onSuccess?.();
					},
				}
			);
		} else {
			const createData: CreateModuleData = {
				name: form.name,
				slug: form.slug,
				description: form.description,
				shortDescription: form.shortDescription || undefined,
				icon: form.icon || undefined,
				color: form.color || undefined,
				pipelinePhase: form.pipelinePhase,
				estimatedDurationMinutes: form.estimatedDurationMinutes,
				displayOrder: form.displayOrder,
				requiresSubscription: form.requiresSubscription,
			};

			createMutation.mutate(createData, {
				onSuccess: () => {
					onOpenChange(false);
					onSuccess?.();
				},
			});
		}
	}, [validate, isEditing, module, form, createMutation, updateMutation, onOpenChange, onSuccess]);

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="max-w-lg">
				<DialogHeader>
					<DialogTitle>{isEditing ? "Edit Module" : "Create Module"}</DialogTitle>
					<DialogDescription>
						{isEditing
							? "Update the module details below."
							: "Fill in the details to create a new module."}
					</DialogDescription>
				</DialogHeader>

				<div className="grid gap-4 py-4">
					{/* Name */}
					<div className="grid gap-2">
						<Label htmlFor="name">Name *</Label>
						<Input
							id="name"
							value={form.name}
							onChange={(e) => handleNameChange(e.target.value)}
							placeholder="e.g., Cognitive Biases"
							disabled={isPending}
						/>
						{errors.name && <p className="text-xs text-destructive">{errors.name}</p>}
					</div>

					{/* Slug */}
					<div className="grid gap-2">
						<Label htmlFor="slug">Slug *</Label>
						<Input
							id="slug"
							value={form.slug}
							onChange={(e) => handleChange("slug", e.target.value)}
							placeholder="e.g., cognitive-biases"
							disabled={isPending}
						/>
						{errors.slug && <p className="text-xs text-destructive">{errors.slug}</p>}
					</div>

					{/* Description */}
					<div className="grid gap-2">
						<Label htmlFor="description">Description *</Label>
						<Textarea
							id="description"
							value={form.description}
							onChange={(e) => handleChange("description", e.target.value)}
							placeholder="Describe what this module covers..."
							rows={3}
							disabled={isPending}
						/>
						{errors.description && <p className="text-xs text-destructive">{errors.description}</p>}
					</div>

					{/* Short Description */}
					<div className="grid gap-2">
						<Label htmlFor="shortDescription">Short Description</Label>
						<Input
							id="shortDescription"
							value={form.shortDescription}
							onChange={(e) => handleChange("shortDescription", e.target.value)}
							placeholder="Brief summary (max 255 chars)"
							maxLength={255}
							disabled={isPending}
						/>
					</div>

					{/* Pipeline Phase */}
					<div className="grid gap-2">
						<Label htmlFor="pipelinePhase">Pipeline Phase *</Label>
						<Select
							value={form.pipelinePhase}
							onValueChange={(value) => handleChange("pipelinePhase", value as PipelinePhase)}
							disabled={isPending}
						>
							<SelectTrigger>
								<SelectValue placeholder="Select phase" />
							</SelectTrigger>
							<SelectContent>
								<SelectItem value="generation">Generation</SelectItem>
								<SelectItem value="analysis">Analysis</SelectItem>
								<SelectItem value="execution">Execution</SelectItem>
							</SelectContent>
						</Select>
					</div>

					{/* Icon & Color */}
					<div className="grid grid-cols-2 gap-4">
						<div className="grid gap-2">
							<Label htmlFor="icon">Icon</Label>
							<Input
								id="icon"
								value={form.icon}
								onChange={(e) => handleChange("icon", e.target.value)}
								placeholder="e.g., 🧠"
								disabled={isPending}
							/>
						</div>
						<div className="grid gap-2">
							<Label htmlFor="color">Color</Label>
							<div className="flex gap-2">
								<Input
									id="color"
									type="color"
									value={form.color}
									onChange={(e) => handleChange("color", e.target.value)}
									className="h-10 w-14 p-1"
									disabled={isPending}
								/>
								<Input
									value={form.color}
									onChange={(e) => handleChange("color", e.target.value)}
									placeholder="#3b82f6"
									className="flex-1"
									disabled={isPending}
								/>
							</div>
							{errors.color && <p className="text-xs text-destructive">{errors.color}</p>}
						</div>
					</div>

					{/* Duration & Order */}
					<div className="grid grid-cols-2 gap-4">
						<div className="grid gap-2">
							<Label htmlFor="duration">Duration (minutes)</Label>
							<Input
								id="duration"
								type="number"
								min={1}
								max={120}
								value={form.estimatedDurationMinutes}
								onChange={(e) =>
									handleChange("estimatedDurationMinutes", Number.parseInt(e.target.value, 10) || 2)
								}
								disabled={isPending}
							/>
						</div>
						<div className="grid gap-2">
							<Label htmlFor="displayOrder">Display Order</Label>
							<Input
								id="displayOrder"
								type="number"
								min={0}
								value={form.displayOrder}
								onChange={(e) =>
									handleChange("displayOrder", Number.parseInt(e.target.value, 10) || 0)
								}
								disabled={isPending}
							/>
						</div>
					</div>

					{/* Requires Subscription */}
					<div className="flex items-center justify-between rounded-lg border p-4">
						<div className="space-y-0.5">
							<Label>Premium Only</Label>
							<p className="text-sm text-muted-foreground">
								Require subscription to access this module
							</p>
						</div>
						<Switch
							checked={form.requiresSubscription}
							onCheckedChange={(checked) => handleChange("requiresSubscription", checked)}
							disabled={isPending}
						/>
					</div>
				</div>

				<DialogFooter>
					<Button variant="outline" onClick={() => onOpenChange(false)} disabled={isPending}>
						Cancel
					</Button>
					<Button onClick={handleSubmit} disabled={isPending}>
						{isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
						{isEditing ? "Save Changes" : "Create Module"}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}

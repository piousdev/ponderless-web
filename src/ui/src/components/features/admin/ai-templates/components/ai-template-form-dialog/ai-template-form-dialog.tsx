/**
 * AITemplateFormDialog Component
 *
 * Dialog for creating and editing AI templates
 */

import { Loader2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import type {
	AITemplateFormDialogProps,
	CreateAITemplateData,
	ExerciseType,
} from "../../ai-templates.types";
import { EXERCISE_TYPES } from "../../ai-templates.types";
import { useCreateAITemplate, useUpdateAITemplate } from "../../hooks";

interface FormState {
	name: string;
	description: string;
	exerciseType: ExerciseType | "";
	model: string;
	temperature: string;
	maxTokensQuestion: string;
	maxTokensEvaluation: string;
	maxSteps: string;
	isDefault: boolean;
	questionSystemPrompt: string;
	questionUserPromptTemplate: string;
	evaluationSystemPrompt: string;
	summarySystemPrompt: string;
}

const initialFormState: FormState = {
	name: "",
	description: "",
	exerciseType: "",
	model: "gpt-4o-mini",
	temperature: "0.3",
	maxTokensQuestion: "500",
	maxTokensEvaluation: "1000",
	maxSteps: "7",
	isDefault: false,
	questionSystemPrompt: "",
	questionUserPromptTemplate: "",
	evaluationSystemPrompt: "",
	summarySystemPrompt: "",
};

const MODEL_OPTIONS = [
	{ value: "gpt-4o-mini", label: "GPT-4o Mini" },
	{ value: "gpt-4o", label: "GPT-4o" },
	{ value: "gpt-4-turbo", label: "GPT-4 Turbo" },
	{ value: "claude-3-5-sonnet-latest", label: "Claude 3.5 Sonnet" },
	{ value: "claude-3-5-haiku-latest", label: "Claude 3.5 Haiku" },
];

export function AITemplateFormDialog({
	template,
	open,
	onOpenChange,
	onSuccess,
}: AITemplateFormDialogProps) {
	const isEditing = !!template;
	const [form, setForm] = useState<FormState>(initialFormState);
	const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});

	const createMutation = useCreateAITemplate();
	const updateMutation = useUpdateAITemplate();
	const isPending = createMutation.isPending || updateMutation.isPending;

	// Reset form when dialog opens/closes
	useEffect(() => {
		if (open && template) {
			setForm({
				name: template.name,
				description: template.description ?? "",
				exerciseType: template.exerciseType ?? "",
				model: template.model,
				temperature: template.temperature,
				maxTokensQuestion: String(template.maxTokensQuestion),
				maxTokensEvaluation: String(template.maxTokensEvaluation),
				maxSteps: String(template.maxSteps),
				isDefault: template.isDefault,
				questionSystemPrompt: template.questionSystemPrompt ?? "",
				questionUserPromptTemplate: template.questionUserPromptTemplate ?? "",
				evaluationSystemPrompt: template.evaluationSystemPrompt ?? "",
				summarySystemPrompt: template.summarySystemPrompt ?? "",
			});
		} else if (open) {
			setForm(initialFormState);
		}
		setErrors({});
	}, [open, template]);

	// Generic field change handler
	const handleChange = useCallback(
		<K extends keyof FormState>(field: K, value: FormState[K]) => {
			setForm((prev) => ({ ...prev, [field]: value }));
			if (errors[field]) {
				setErrors((prev) => ({ ...prev, [field]: undefined }));
			}
		},
		[errors]
	);

	// Validation
	const validate = useCallback((): boolean => {
		const newErrors: Partial<Record<keyof FormState, string>> = {};

		if (!form.name.trim()) {
			newErrors.name = "Name is required";
		}

		const temp = Number.parseFloat(form.temperature);
		if (Number.isNaN(temp) || temp < 0 || temp > 1) {
			newErrors.temperature = "Temperature must be between 0 and 1";
		}

		const maxQ = Number.parseInt(form.maxTokensQuestion, 10);
		if (Number.isNaN(maxQ) || maxQ < 100 || maxQ > 4000) {
			newErrors.maxTokensQuestion = "Must be between 100 and 4000";
		}

		const maxE = Number.parseInt(form.maxTokensEvaluation, 10);
		if (Number.isNaN(maxE) || maxE < 100 || maxE > 8000) {
			newErrors.maxTokensEvaluation = "Must be between 100 and 8000";
		}

		const steps = Number.parseInt(form.maxSteps, 10);
		if (Number.isNaN(steps) || steps < 1 || steps > 10) {
			newErrors.maxSteps = "Must be between 1 and 10";
		}

		setErrors(newErrors);
		return Object.keys(newErrors).length === 0;
	}, [form]);

	// Submit handler
	const handleSubmit = useCallback(() => {
		if (!validate()) return;

		const data: CreateAITemplateData = {
			name: form.name.trim(),
			description: form.description.trim() || null,
			exerciseType: form.exerciseType || null,
			model: form.model,
			temperature: Number.parseFloat(form.temperature),
			maxTokensQuestion: Number.parseInt(form.maxTokensQuestion, 10),
			maxTokensEvaluation: Number.parseInt(form.maxTokensEvaluation, 10),
			maxSteps: Number.parseInt(form.maxSteps, 10),
			isDefault: form.isDefault,
			questionSystemPrompt: form.questionSystemPrompt.trim() || null,
			questionUserPromptTemplate: form.questionUserPromptTemplate.trim() || null,
			evaluationSystemPrompt: form.evaluationSystemPrompt.trim() || null,
			summarySystemPrompt: form.summarySystemPrompt.trim() || null,
		};

		if (isEditing && template) {
			updateMutation.mutate(
				{ templateId: template.id, data },
				{
					onSuccess: () => {
						onOpenChange(false);
						onSuccess?.();
					},
				}
			);
		} else {
			createMutation.mutate(data, {
				onSuccess: () => {
					onOpenChange(false);
					onSuccess?.();
				},
			});
		}
	}, [
		validate,
		form,
		isEditing,
		template,
		createMutation,
		updateMutation,
		onOpenChange,
		onSuccess,
	]);

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
				<DialogHeader>
					<DialogTitle>{isEditing ? "Edit AI Template" : "Create AI Template"}</DialogTitle>
					<DialogDescription>
						{isEditing
							? "Update the template configuration for AI-powered exercise evaluation."
							: "Create a new template to customize how AI evaluates exercise responses."}
					</DialogDescription>
				</DialogHeader>

				<Tabs defaultValue="general" className="w-full">
					<TabsList className="grid w-full grid-cols-3">
						<TabsTrigger value="general">General</TabsTrigger>
						<TabsTrigger value="prompts">Prompts</TabsTrigger>
						<TabsTrigger value="settings">Settings</TabsTrigger>
					</TabsList>

					{/* General Tab */}
					<TabsContent value="general" className="space-y-4 mt-4">
						<div className="grid gap-4">
							{/* Name */}
							<div className="grid gap-2">
								<Label htmlFor="name">Name *</Label>
								<Input
									id="name"
									value={form.name}
									onChange={(e) => handleChange("name", e.target.value)}
									placeholder="e.g., Root Cause Analysis Template"
									disabled={isPending}
								/>
								{errors.name && <p className="text-xs text-destructive">{errors.name}</p>}
							</div>

							{/* Description */}
							<div className="grid gap-2">
								<Label htmlFor="description">Description</Label>
								<Textarea
									id="description"
									value={form.description}
									onChange={(e) => handleChange("description", e.target.value)}
									placeholder="Brief description of what this template does..."
									rows={2}
									disabled={isPending}
								/>
							</div>

							{/* Exercise Type */}
							<div className="grid gap-2">
								<Label htmlFor="exerciseType">Exercise Type</Label>
								<Select
									value={form.exerciseType || "generic"}
									onValueChange={(value) =>
										handleChange("exerciseType", value === "generic" ? "" : (value as ExerciseType))
									}
									disabled={isPending}
								>
									<SelectTrigger id="exerciseType">
										<SelectValue placeholder="Select type" />
									</SelectTrigger>
									<SelectContent>
										<SelectItem value="generic">Generic (All Types)</SelectItem>
										{EXERCISE_TYPES.map((type) => (
											<SelectItem key={type} value={type}>
												{type.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())}
											</SelectItem>
										))}
									</SelectContent>
								</Select>
								<p className="text-xs text-muted-foreground">
									Leave as "Generic" for a template that applies to all exercise types.
								</p>
							</div>

							{/* Is Default */}
							<div className="flex items-center space-x-2">
								<Checkbox
									id="isDefault"
									checked={form.isDefault}
									onCheckedChange={(checked) => handleChange("isDefault", !!checked)}
									disabled={isPending}
								/>
								<Label htmlFor="isDefault" className="text-sm font-normal">
									Set as default template for this exercise type
								</Label>
							</div>
						</div>
					</TabsContent>

					{/* Prompts Tab */}
					<TabsContent value="prompts" className="space-y-4 mt-4">
						<div className="grid gap-4">
							{/* Question System Prompt */}
							<div className="grid gap-2">
								<Label htmlFor="questionSystemPrompt">Question System Prompt</Label>
								<Textarea
									id="questionSystemPrompt"
									value={form.questionSystemPrompt}
									onChange={(e) => handleChange("questionSystemPrompt", e.target.value)}
									placeholder="System prompt for generating follow-up questions..."
									rows={4}
									disabled={isPending}
									className="font-mono text-sm"
								/>
							</div>

							{/* Question User Prompt Template */}
							<div className="grid gap-2">
								<Label htmlFor="questionUserPromptTemplate">Question User Prompt Template</Label>
								<Textarea
									id="questionUserPromptTemplate"
									value={form.questionUserPromptTemplate}
									onChange={(e) => handleChange("questionUserPromptTemplate", e.target.value)}
									placeholder="User prompt template with {{variables}}..."
									rows={4}
									disabled={isPending}
									className="font-mono text-sm"
								/>
							</div>

							{/* Evaluation System Prompt */}
							<div className="grid gap-2">
								<Label htmlFor="evaluationSystemPrompt">Evaluation System Prompt</Label>
								<Textarea
									id="evaluationSystemPrompt"
									value={form.evaluationSystemPrompt}
									onChange={(e) => handleChange("evaluationSystemPrompt", e.target.value)}
									placeholder="System prompt for evaluating responses..."
									rows={4}
									disabled={isPending}
									className="font-mono text-sm"
								/>
							</div>

							{/* Summary System Prompt */}
							<div className="grid gap-2">
								<Label htmlFor="summarySystemPrompt">Summary System Prompt</Label>
								<Textarea
									id="summarySystemPrompt"
									value={form.summarySystemPrompt}
									onChange={(e) => handleChange("summarySystemPrompt", e.target.value)}
									placeholder="System prompt for generating session summaries..."
									rows={4}
									disabled={isPending}
									className="font-mono text-sm"
								/>
							</div>
						</div>
					</TabsContent>

					{/* Settings Tab */}
					<TabsContent value="settings" className="space-y-4 mt-4">
						<div className="grid gap-4">
							{/* Model */}
							<div className="grid gap-2">
								<Label htmlFor="model">AI Model</Label>
								<Select
									value={form.model}
									onValueChange={(value) => handleChange("model", value)}
									disabled={isPending}
								>
									<SelectTrigger id="model">
										<SelectValue placeholder="Select model" />
									</SelectTrigger>
									<SelectContent>
										{MODEL_OPTIONS.map((option) => (
											<SelectItem key={option.value} value={option.value}>
												{option.label}
											</SelectItem>
										))}
									</SelectContent>
								</Select>
							</div>

							{/* Temperature */}
							<div className="grid gap-2">
								<Label htmlFor="temperature">Temperature</Label>
								<Input
									id="temperature"
									type="number"
									step="0.1"
									min="0"
									max="1"
									value={form.temperature}
									onChange={(e) => handleChange("temperature", e.target.value)}
									disabled={isPending}
								/>
								{errors.temperature && (
									<p className="text-xs text-destructive">{errors.temperature}</p>
								)}
								<p className="text-xs text-muted-foreground">
									Lower values (0.1-0.3) are more focused, higher values (0.7-1.0) more creative.
								</p>
							</div>

							{/* Max Tokens */}
							<div className="grid grid-cols-2 gap-4">
								<div className="grid gap-2">
									<Label htmlFor="maxTokensQuestion">Max Tokens (Question)</Label>
									<Input
										id="maxTokensQuestion"
										type="number"
										min="100"
										max="4000"
										value={form.maxTokensQuestion}
										onChange={(e) => handleChange("maxTokensQuestion", e.target.value)}
										disabled={isPending}
									/>
									{errors.maxTokensQuestion && (
										<p className="text-xs text-destructive">{errors.maxTokensQuestion}</p>
									)}
								</div>
								<div className="grid gap-2">
									<Label htmlFor="maxTokensEvaluation">Max Tokens (Evaluation)</Label>
									<Input
										id="maxTokensEvaluation"
										type="number"
										min="100"
										max="8000"
										value={form.maxTokensEvaluation}
										onChange={(e) => handleChange("maxTokensEvaluation", e.target.value)}
										disabled={isPending}
									/>
									{errors.maxTokensEvaluation && (
										<p className="text-xs text-destructive">{errors.maxTokensEvaluation}</p>
									)}
								</div>
							</div>

							{/* Max Steps */}
							<div className="grid gap-2">
								<Label htmlFor="maxSteps">Max Steps</Label>
								<Input
									id="maxSteps"
									type="number"
									min="1"
									max="10"
									value={form.maxSteps}
									onChange={(e) => handleChange("maxSteps", e.target.value)}
									disabled={isPending}
								/>
								{errors.maxSteps && <p className="text-xs text-destructive">{errors.maxSteps}</p>}
								<p className="text-xs text-muted-foreground">
									Maximum number of question-answer steps in an exercise session.
								</p>
							</div>
						</div>
					</TabsContent>
				</Tabs>

				<DialogFooter>
					<Button variant="outline" onClick={() => onOpenChange(false)} disabled={isPending}>
						Cancel
					</Button>
					<Button onClick={handleSubmit} disabled={isPending}>
						{isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
						{isEditing ? "Save Changes" : "Create Template"}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}

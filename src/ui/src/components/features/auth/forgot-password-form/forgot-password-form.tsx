"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import {
	Form,
	FormControl,
	FormField,
	FormItem,
	FormLabel,
	FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";
import type {
	ForgotPasswordFormProps,
	ForgotPasswordFormValues,
} from "./forgot-password-form.types";

const forgotPasswordSchema = z.object({
	email: z.string().email("Please enter a valid email address"),
});

/**
 * Forgot password form component for requesting password reset.
 *
 * @example
 * ```tsx
 * <ForgotPasswordForm
 *   onSuccess={() => console.log("Reset email sent")}
 *   showLoginLink
 * />
 * ```
 */
export function ForgotPasswordForm({
	onSuccess,
	onError,
	showLoginLink = true,
}: ForgotPasswordFormProps) {
	const [isLoading, setIsLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [isSuccess, setIsSuccess] = useState(false);

	const form = useForm<ForgotPasswordFormValues>({
		resolver: zodResolver(forgotPasswordSchema),
		defaultValues: {
			email: "",
		},
	});

	async function onSubmit(values: ForgotPasswordFormValues) {
		setIsLoading(true);
		setError(null);

		try {
			await api("/auth/forget-password", {
				method: "POST",
				body: {
					email: values.email,
					redirectTo: `${window.location.origin}/reset-password`,
				},
			});

			setIsSuccess(true);
			onSuccess?.();
		} catch (err) {
			const errorMessage = err instanceof Error ? err.message : "Failed to send reset email";
			setError(errorMessage);
			onError?.(err instanceof Error ? err : new Error(errorMessage));
		} finally {
			setIsLoading(false);
		}
	}

	if (isSuccess) {
		return (
			<div className="space-y-4 text-center">
				<div className="rounded-md bg-primary/10 p-4">
					<h3 className="font-medium text-primary">Check your email</h3>
					<p className="mt-2 text-sm text-muted-foreground">
						We've sent a password reset link to your email address.
					</p>
				</div>
				{showLoginLink && (
					<p className="text-sm text-muted-foreground">
						<a href="/login" className="text-primary hover:underline">
							Back to sign in
						</a>
					</p>
				)}
			</div>
		);
	}

	return (
		<Form {...form}>
			<form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
				{error && (
					<div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">{error}</div>
				)}

				<FormField
					control={form.control}
					name="email"
					render={({ field }) => (
						<FormItem>
							<FormLabel>Email</FormLabel>
							<FormControl>
								<Input
									type="email"
									placeholder="you@example.com"
									autoComplete="email"
									disabled={isLoading}
									{...field}
								/>
							</FormControl>
							<FormMessage />
						</FormItem>
					)}
				/>

				<Button type="submit" className="w-full" disabled={isLoading}>
					{isLoading ? "Sending..." : "Send Reset Link"}
				</Button>

				{showLoginLink && (
					<p className="text-center text-sm text-muted-foreground">
						Remember your password?{" "}
						<a href="/login" className="text-primary hover:underline">
							Sign in
						</a>
					</p>
				)}
			</form>
		</Form>
	);
}

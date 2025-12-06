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
import type { ResetPasswordFormProps, ResetPasswordFormValues } from "./reset-password-form.types";

const resetPasswordSchema = z
	.object({
		password: z
			.string()
			.min(8, "Password must be at least 8 characters")
			.regex(/[A-Z]/, "Password must contain at least one uppercase letter")
			.regex(/[a-z]/, "Password must contain at least one lowercase letter")
			.regex(/[0-9]/, "Password must contain at least one number"),
		confirmPassword: z.string(),
	})
	.refine((data) => data.password === data.confirmPassword, {
		message: "Passwords don't match",
		path: ["confirmPassword"],
	});

/**
 * Reset password form component for setting a new password.
 *
 * @example
 * ```tsx
 * <ResetPasswordForm
 *   token={searchParams.token}
 *   onSuccess={() => window.location.href = '/login'}
 *   redirectTo="/login"
 * />
 * ```
 */
export function ResetPasswordForm({
	token,
	onSuccess,
	onError,
	redirectTo = "/login",
}: ResetPasswordFormProps) {
	const [isLoading, setIsLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [isSuccess, setIsSuccess] = useState(false);

	const form = useForm<ResetPasswordFormValues>({
		resolver: zodResolver(resetPasswordSchema),
		defaultValues: {
			password: "",
			confirmPassword: "",
		},
	});

	async function onSubmit(values: ResetPasswordFormValues) {
		setIsLoading(true);
		setError(null);

		try {
			await api("/auth/reset-password", {
				method: "POST",
				body: {
					newPassword: values.password,
					token,
				},
			});

			setIsSuccess(true);
			onSuccess?.();

			// Redirect after a short delay to show success message
			if (redirectTo) {
				setTimeout(() => {
					window.location.href = redirectTo;
				}, 2000);
			}
		} catch (err) {
			const errorMessage = err instanceof Error ? err.message : "Failed to reset password";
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
					<h3 className="font-medium text-primary">Password reset successful</h3>
					<p className="mt-2 text-sm text-muted-foreground">
						Your password has been updated. Redirecting to sign in...
					</p>
				</div>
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
					name="password"
					render={({ field }) => (
						<FormItem>
							<FormLabel>New Password</FormLabel>
							<FormControl>
								<Input
									type="password"
									placeholder="Create a new password"
									autoComplete="new-password"
									disabled={isLoading}
									{...field}
								/>
							</FormControl>
							<FormMessage />
						</FormItem>
					)}
				/>

				<FormField
					control={form.control}
					name="confirmPassword"
					render={({ field }) => (
						<FormItem>
							<FormLabel>Confirm Password</FormLabel>
							<FormControl>
								<Input
									type="password"
									placeholder="Confirm your new password"
									autoComplete="new-password"
									disabled={isLoading}
									{...field}
								/>
							</FormControl>
							<FormMessage />
						</FormItem>
					)}
				/>

				<Button type="submit" className="w-full" disabled={isLoading}>
					{isLoading ? "Resetting..." : "Reset Password"}
				</Button>

				<p className="text-center text-sm text-muted-foreground">
					<a href="/login" className="text-primary hover:underline">
						Back to sign in
					</a>
				</p>
			</form>
		</Form>
	);
}

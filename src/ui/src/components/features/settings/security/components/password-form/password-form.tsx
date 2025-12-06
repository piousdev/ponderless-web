"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/components/ui/button";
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
import { Skeleton } from "@/components/ui/skeleton";
import { useIsMobile, useSetPassword } from "@/hooks";
import { authClient } from "@/lib/auth";
import { cn } from "@/lib/utils";
import type {
	ChangePasswordFormValues,
	PasswordFormProps,
	PasswordStrength,
	PasswordStrengthIndicatorProps,
	SetPasswordFormValues,
} from "./password-form.types";

/**
 * Schema for changing password (requires current password)
 */
const changePasswordSchema = z
	.object({
		currentPassword: z.string().min(1, "Current password is required"),
		newPassword: z
			.string()
			.min(14, "Password must be at least 14 characters")
			.regex(/[a-z]/, "Password must contain at least one lowercase letter")
			.regex(/[A-Z]/, "Password must contain at least one uppercase letter")
			.regex(/[0-9]/, "Password must contain at least one number"),
		confirmPassword: z.string().min(1, "Please confirm your password"),
	})
	.refine((data) => data.newPassword === data.confirmPassword, {
		message: "Passwords don't match",
		path: ["confirmPassword"],
	});

/**
 * Schema for setting password (no current password needed)
 */
const setPasswordSchema = z
	.object({
		newPassword: z
			.string()
			.min(14, "Password must be at least 14 characters")
			.regex(/[a-z]/, "Password must contain at least one lowercase letter")
			.regex(/[A-Z]/, "Password must contain at least one uppercase letter")
			.regex(/[0-9]/, "Password must contain at least one number"),
		confirmPassword: z.string().min(1, "Please confirm your password"),
	})
	.refine((data) => data.newPassword === data.confirmPassword, {
		message: "Passwords don't match",
		path: ["confirmPassword"],
	});

/**
 * Calculate password strength
 */
function calculateStrength(password: string): PasswordStrength {
	if (!password) return "weak";

	let score = 0;

	// Length checks
	if (password.length >= 14) score += 1;
	if (password.length >= 20) score += 1;

	// Character type checks
	if (/[a-z]/.test(password)) score += 1;
	if (/[A-Z]/.test(password)) score += 1;
	if (/[0-9]/.test(password)) score += 1;
	if (/[^a-zA-Z0-9]/.test(password)) score += 1;

	if (score <= 2) return "weak";
	if (score <= 4) return "fair";
	if (score <= 5) return "good";
	return "strong";
}

/**
 * Password strength indicator component
 */
export function PasswordStrengthIndicator({ password }: PasswordStrengthIndicatorProps) {
	const strength = calculateStrength(password);

	const strengthConfig: Record<PasswordStrength, { label: string; color: string; bars: number }> = {
		weak: { label: "Weak", color: "bg-destructive", bars: 1 },
		fair: { label: "Fair", color: "bg-orange-500", bars: 2 },
		good: { label: "Good", color: "bg-yellow-500", bars: 3 },
		strong: { label: "Strong", color: "bg-green-500", bars: 4 },
	};

	const config = strengthConfig[strength];

	if (!password) return null;

	return (
		<div className="space-y-2">
			<div className="flex gap-1">
				{[1, 2, 3, 4].map((bar) => (
					<div
						key={bar}
						className={cn(
							"h-1 flex-1 rounded-full transition-colors",
							bar <= config.bars ? config.color : "bg-muted"
						)}
					/>
				))}
			</div>
			<p className="text-xs text-muted-foreground">
				Password strength: <span className="font-medium">{config.label}</span>
			</p>
		</div>
	);
}

/**
 * Loading skeleton for password form
 */
function PasswordFormSkeleton() {
	return (
		<div className="space-y-5">
			<div className="space-y-2">
				<Skeleton className="h-4 w-24" />
				<Skeleton className="h-10 max-w-md" />
			</div>
			<div className="space-y-2">
				<Skeleton className="h-4 w-32" />
				<Skeleton className="h-10 max-w-md" />
			</div>
			<div className="max-w-md flex justify-end">
				<Skeleton className="h-10 w-[140px]" />
			</div>
		</div>
	);
}

/**
 * Change password form for users who already have a password
 */
function ChangePasswordForm({ onSuccess }: { readonly onSuccess?: () => void }) {
	const isMobile = useIsMobile();
	const [isLoading, setIsLoading] = useState(false);
	const [showCurrentPassword, setShowCurrentPassword] = useState(false);
	const [showNewPassword, setShowNewPassword] = useState(false);
	const [showConfirmPassword, setShowConfirmPassword] = useState(false);

	const form = useForm<ChangePasswordFormValues>({
		resolver: zodResolver(changePasswordSchema),
		defaultValues: {
			currentPassword: "",
			newPassword: "",
			confirmPassword: "",
		},
	});

	const newPassword = form.watch("newPassword");

	async function onSubmit(values: ChangePasswordFormValues) {
		setIsLoading(true);

		try {
			const result = await authClient.changePassword({
				currentPassword: values.currentPassword,
				newPassword: values.newPassword,
				revokeOtherSessions: true,
			});

			if (result.error) {
				throw new Error(result.error.message || "Failed to change password");
			}

			toast.success("Password changed", {
				description: "Your password has been updated successfully.",
			});

			form.reset();
			onSuccess?.();
		} catch (error) {
			const message = error instanceof Error ? error.message : "Failed to change password";
			toast.error("Password change failed", {
				description: message,
			});
		} finally {
			setIsLoading(false);
		}
	}

	return (
		<Form {...form}>
			<form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
				<FormField
					control={form.control}
					name="currentPassword"
					render={({ field }) => (
						<FormItem>
							<FormLabel className="text-xs text-muted-foreground">Current password</FormLabel>
							<FormControl>
								<div className="relative max-w-md">
									<Input
										type={showCurrentPassword ? "text" : "password"}
										placeholder="Enter your current password"
										autoComplete="current-password"
										disabled={isLoading}
										className={cn("pr-10", isMobile && "h-12")}
										{...field}
									/>
									<Button
										type="button"
										variant="ghost"
										size="sm"
										className="absolute right-0 top-0 h-full px-3 hover:bg-transparent"
										onClick={() => setShowCurrentPassword(!showCurrentPassword)}
									>
										{showCurrentPassword ? (
											<EyeOff className="h-4 w-4 text-muted-foreground" />
										) : (
											<Eye className="h-4 w-4 text-muted-foreground" />
										)}
										<span className="sr-only">
											{showCurrentPassword ? "Hide password" : "Show password"}
										</span>
									</Button>
								</div>
							</FormControl>
							<FormMessage />
						</FormItem>
					)}
				/>

				<FormField
					control={form.control}
					name="newPassword"
					render={({ field }) => (
						<FormItem>
							<FormLabel className="text-xs text-muted-foreground">New password</FormLabel>
							<FormControl>
								<div className="relative max-w-md">
									<Input
										type={showNewPassword ? "text" : "password"}
										placeholder="Enter your new password"
										autoComplete="new-password"
										disabled={isLoading}
										className={cn("pr-10", isMobile && "h-12")}
										{...field}
									/>
									<Button
										type="button"
										variant="ghost"
										size="sm"
										className="absolute right-0 top-0 h-full px-3 hover:bg-transparent"
										onClick={() => setShowNewPassword(!showNewPassword)}
									>
										{showNewPassword ? (
											<EyeOff className="h-4 w-4 text-muted-foreground" />
										) : (
											<Eye className="h-4 w-4 text-muted-foreground" />
										)}
										<span className="sr-only">
											{showNewPassword ? "Hide password" : "Show password"}
										</span>
									</Button>
								</div>
							</FormControl>
							<div className="max-w-md">
								<PasswordStrengthIndicator password={newPassword} />
							</div>
							<FormDescription className="text-xs">
								At least 14 characters with uppercase, lowercase, and a number.
							</FormDescription>
							<FormMessage />
						</FormItem>
					)}
				/>

				<FormField
					control={form.control}
					name="confirmPassword"
					render={({ field }) => (
						<FormItem>
							<FormLabel className="text-xs text-muted-foreground">Confirm new password</FormLabel>
							<FormControl>
								<div className="relative max-w-md">
									<Input
										type={showConfirmPassword ? "text" : "password"}
										placeholder="Confirm your new password"
										autoComplete="new-password"
										disabled={isLoading}
										className={cn("pr-10", isMobile && "h-12")}
										{...field}
									/>
									<Button
										type="button"
										variant="ghost"
										size="sm"
										className="absolute right-0 top-0 h-full px-3 hover:bg-transparent"
										onClick={() => setShowConfirmPassword(!showConfirmPassword)}
									>
										{showConfirmPassword ? (
											<EyeOff className="h-4 w-4 text-muted-foreground" />
										) : (
											<Eye className="h-4 w-4 text-muted-foreground" />
										)}
										<span className="sr-only">
											{showConfirmPassword ? "Hide password" : "Show password"}
										</span>
									</Button>
								</div>
							</FormControl>
							<FormMessage />
						</FormItem>
					)}
				/>

				<div className={cn("pt-2 max-w-md", !isMobile && "flex justify-end")}>
					<Button
						type="submit"
						disabled={isLoading}
						className={isMobile ? "h-12 w-full" : "min-w-[140px]"}
					>
						{isLoading ? "Updating..." : "Update password"}
					</Button>
				</div>
			</form>
		</Form>
	);
}

/**
 * Set password form for OAuth-only users who don't have a password
 */
function SetPasswordForm({ onSuccess }: { readonly onSuccess?: () => void }) {
	const isMobile = useIsMobile();
	const setPassword = useSetPassword();
	const [showNewPassword, setShowNewPassword] = useState(false);
	const [showConfirmPassword, setShowConfirmPassword] = useState(false);

	const form = useForm<SetPasswordFormValues>({
		resolver: zodResolver(setPasswordSchema),
		defaultValues: {
			newPassword: "",
			confirmPassword: "",
		},
	});

	const newPassword = form.watch("newPassword");

	async function onSubmit(values: SetPasswordFormValues) {
		try {
			await setPassword.mutateAsync({
				newPassword: values.newPassword,
				confirmPassword: values.confirmPassword,
			});

			toast.success("Password set", {
				description:
					"Your password has been set successfully. You can now sign in with email and password.",
			});

			form.reset();
			onSuccess?.();
		} catch (error) {
			const message = error instanceof Error ? error.message : "Failed to set password";
			toast.error("Failed to set password", {
				description: message,
			});
		}
	}

	return (
		<Form {...form}>
			<form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
				<p className="text-sm text-muted-foreground max-w-md">
					You signed up using a social account. Add a password to also sign in with your email.
				</p>

				<FormField
					control={form.control}
					name="newPassword"
					render={({ field }) => (
						<FormItem>
							<FormLabel className="text-xs text-muted-foreground">Password</FormLabel>
							<FormControl>
								<div className="relative max-w-md">
									<Input
										type={showNewPassword ? "text" : "password"}
										placeholder="Enter your password"
										autoComplete="new-password"
										disabled={setPassword.isPending}
										className={cn("pr-10", isMobile && "h-12")}
										{...field}
									/>
									<Button
										type="button"
										variant="ghost"
										size="sm"
										className="absolute right-0 top-0 h-full px-3 hover:bg-transparent"
										onClick={() => setShowNewPassword(!showNewPassword)}
									>
										{showNewPassword ? (
											<EyeOff className="h-4 w-4 text-muted-foreground" />
										) : (
											<Eye className="h-4 w-4 text-muted-foreground" />
										)}
										<span className="sr-only">
											{showNewPassword ? "Hide password" : "Show password"}
										</span>
									</Button>
								</div>
							</FormControl>
							<div className="max-w-md">
								<PasswordStrengthIndicator password={newPassword} />
							</div>
							<FormDescription className="text-xs">
								At least 14 characters with uppercase, lowercase, and a number.
							</FormDescription>
							<FormMessage />
						</FormItem>
					)}
				/>

				<FormField
					control={form.control}
					name="confirmPassword"
					render={({ field }) => (
						<FormItem>
							<FormLabel className="text-xs text-muted-foreground">Confirm password</FormLabel>
							<FormControl>
								<div className="relative max-w-md">
									<Input
										type={showConfirmPassword ? "text" : "password"}
										placeholder="Confirm your password"
										autoComplete="new-password"
										disabled={setPassword.isPending}
										className={cn("pr-10", isMobile && "h-12")}
										{...field}
									/>
									<Button
										type="button"
										variant="ghost"
										size="sm"
										className="absolute right-0 top-0 h-full px-3 hover:bg-transparent"
										onClick={() => setShowConfirmPassword(!showConfirmPassword)}
									>
										{showConfirmPassword ? (
											<EyeOff className="h-4 w-4 text-muted-foreground" />
										) : (
											<Eye className="h-4 w-4 text-muted-foreground" />
										)}
										<span className="sr-only">
											{showConfirmPassword ? "Hide password" : "Show password"}
										</span>
									</Button>
								</div>
							</FormControl>
							<FormMessage />
						</FormItem>
					)}
				/>

				<div className={cn("pt-2 max-w-md", !isMobile && "flex justify-end")}>
					<Button
						type="submit"
						disabled={setPassword.isPending}
						className={isMobile ? "h-12 w-full" : "min-w-[140px]"}
					>
						{setPassword.isPending ? "Setting password..." : "Set password"}
					</Button>
				</div>
			</form>
		</Form>
	);
}

/**
 * Password form component for setting or changing user password.
 *
 * Features:
 * - Detects if user has existing password via `hasPassword` prop
 * - Shows "Set Password" form for OAuth-only users (no current password field)
 * - Shows "Change Password" form for users with existing password
 * - Password strength indicator
 * - Requirements: 14+ chars, uppercase, lowercase, number
 *
 * @example
 * ```tsx
 * // With security settings hook
 * const { data } = useSecuritySettings();
 * <PasswordForm hasPassword={data?.hasPassword} onSuccess={() => console.log('Done!')} />
 *
 * // Explicitly for OAuth-only users
 * <PasswordForm hasPassword={false} />
 *
 * // Explicitly for users with password
 * <PasswordForm hasPassword={true} />
 * ```
 */
export function PasswordForm({ hasPassword, onSuccess }: PasswordFormProps) {
	// Show loading skeleton while hasPassword is being determined
	if (hasPassword === undefined) {
		return <PasswordFormSkeleton />;
	}

	// Show "Set Password" form for OAuth-only users
	if (!hasPassword) {
		return <SetPasswordForm onSuccess={onSuccess} />;
	}

	// Show "Change Password" form for users with existing password
	return <ChangePasswordForm onSuccess={onSuccess} />;
}

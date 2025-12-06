"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
	Form,
	FormControl,
	FormField,
	FormItem,
	FormLabel,
	FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { signIn, signUp } from "@/lib/auth";
import type { RegisterFormProps, RegisterFormValues } from "./register-form.types";

/**
 * Register form schema with terms validation
 */
const registerSchemaWithTerms = z
	.object({
		name: z.string().min(2, "Name must be at least 2 characters"),
		email: z.string().email("Please enter a valid email address"),
		password: z
			.string()
			.min(8, "Password must be at least 8 characters")
			.regex(/[A-Z]/, "Password must contain at least one uppercase letter")
			.regex(/[a-z]/, "Password must contain at least one lowercase letter")
			.regex(/[0-9]/, "Password must contain at least one number"),
		confirmPassword: z.string(),
		acceptTerms: z.boolean().refine((val) => val === true, {
			message: "You must accept the terms and privacy policy",
		}),
	})
	.refine((data) => data.password === data.confirmPassword, {
		message: "Passwords don't match",
		path: ["confirmPassword"],
	});

/**
 * Register form schema without terms validation
 */
const registerSchemaWithoutTerms = z
	.object({
		name: z.string().min(2, "Name must be at least 2 characters"),
		email: z.string().email("Please enter a valid email address"),
		password: z
			.string()
			.min(8, "Password must be at least 8 characters")
			.regex(/[A-Z]/, "Password must contain at least one uppercase letter")
			.regex(/[a-z]/, "Password must contain at least one lowercase letter")
			.regex(/[0-9]/, "Password must contain at least one number"),
		confirmPassword: z.string(),
		acceptTerms: z.boolean().optional(),
	})
	.refine((data) => data.password === data.confirmPassword, {
		message: "Passwords don't match",
		path: ["confirmPassword"],
	});

/**
 * Registration form component with email/password and social authentication.
 *
 * @example
 * ```tsx
 * <RegisterForm
 *   onSuccess={() => window.location.href = '/onboarding'}
 *   showSocialLogin
 *   showTermsCheckbox
 * />
 * ```
 */
export function RegisterForm({
	onSuccess,
	onError,
	redirectTo = "/",
	showLoginLink = true,
	showSocialLogin = true,
	showTermsCheckbox = true,
	termsUrl = "/terms",
	privacyUrl = "/privacy",
}: RegisterFormProps) {
	const [isLoading, setIsLoading] = useState(false);
	const [socialLoading, setSocialLoading] = useState<string | null>(null);
	const [error, setError] = useState<string | null>(null);

	const registerSchema = showTermsCheckbox ? registerSchemaWithTerms : registerSchemaWithoutTerms;

	const form = useForm<RegisterFormValues>({
		resolver: zodResolver(registerSchema),
		defaultValues: {
			name: "",
			email: "",
			password: "",
			confirmPassword: "",
			acceptTerms: false,
		},
	});

	async function onSubmit(values: RegisterFormValues) {
		setIsLoading(true);
		setError(null);

		try {
			const response = await signUp.email({
				name: values.name,
				email: values.email,
				password: values.password,
			});

			if (response.error) {
				throw new Error(response.error.message || "Registration failed");
			}

			if (response.data) {
				onSuccess?.(response.data);
				if (redirectTo) {
					window.location.href = redirectTo;
				}
			}
		} catch (err) {
			const errorMessage = err instanceof Error ? err.message : "Registration failed";
			setError(errorMessage);
			onError?.(err instanceof Error ? err : new Error(errorMessage));
		} finally {
			setIsLoading(false);
		}
	}

	async function handleSocialLogin(provider: "google" | "apple") {
		setSocialLoading(provider);
		setError(null);

		try {
			await signIn.social({
				provider,
				callbackURL: redirectTo,
			});
		} catch (err) {
			const errorMessage = err instanceof Error ? err.message : `${provider} login failed`;
			setError(errorMessage);
			onError?.(err instanceof Error ? err : new Error(errorMessage));
			setSocialLoading(null);
		}
	}

	const isDisabled = isLoading || socialLoading !== null;

	return (
		<div className="space-y-6">
			{showSocialLogin && (
				<>
					<div className="grid gap-3">
						<Button
							type="button"
							variant="outline"
							className="w-full"
							disabled={isDisabled}
							onClick={() => handleSocialLogin("google")}
						>
							{socialLoading === "google" ? (
								"Connecting..."
							) : (
								<>
									<GoogleIcon className="mr-2 h-4 w-4" />
									Continue with Google
								</>
							)}
						</Button>
						<Button
							type="button"
							variant="outline"
							className="w-full"
							disabled={isDisabled}
							onClick={() => handleSocialLogin("apple")}
						>
							{socialLoading === "apple" ? (
								"Connecting..."
							) : (
								<>
									<AppleIcon className="mr-2 h-4 w-4" />
									Continue with Apple
								</>
							)}
						</Button>
					</div>

					<div className="relative">
						<div className="absolute inset-0 flex items-center">
							<Separator className="w-full" />
						</div>
						<div className="relative flex justify-center text-xs uppercase">
							<span className="bg-background px-2 text-muted-foreground">
								Or continue with email
							</span>
						</div>
					</div>
				</>
			)}

			<Form {...form}>
				<form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
					{error && (
						<div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">{error}</div>
					)}

					<FormField
						control={form.control}
						name="name"
						render={({ field }) => (
							<FormItem>
								<FormLabel>Name</FormLabel>
								<FormControl>
									<Input
										type="text"
										placeholder="Your name"
										autoComplete="name"
										disabled={isDisabled}
										{...field}
									/>
								</FormControl>
								<FormMessage />
							</FormItem>
						)}
					/>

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
										disabled={isDisabled}
										{...field}
									/>
								</FormControl>
								<FormMessage />
							</FormItem>
						)}
					/>

					<FormField
						control={form.control}
						name="password"
						render={({ field }) => (
							<FormItem>
								<FormLabel>Password</FormLabel>
								<FormControl>
									<Input
										type="password"
										placeholder="Create a password"
										autoComplete="new-password"
										disabled={isDisabled}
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
										placeholder="Confirm your password"
										autoComplete="new-password"
										disabled={isDisabled}
										{...field}
									/>
								</FormControl>
								<FormMessage />
							</FormItem>
						)}
					/>

					{showTermsCheckbox && (
						<FormField
							control={form.control}
							name="acceptTerms"
							render={({ field }) => (
								<FormItem className="flex flex-row items-start space-x-2 space-y-0">
									<FormControl>
										<Checkbox
											checked={field.value}
											onCheckedChange={field.onChange}
											disabled={isDisabled}
										/>
									</FormControl>
									<div className="space-y-1 leading-none">
										<FormLabel className="text-sm font-normal">
											I agree to the{" "}
											<a
												href={termsUrl}
												className="text-primary hover:underline"
												target="_blank"
												rel="noopener noreferrer"
											>
												Terms of Service
											</a>{" "}
											and{" "}
											<a
												href={privacyUrl}
												className="text-primary hover:underline"
												target="_blank"
												rel="noopener noreferrer"
											>
												Privacy Policy
											</a>
										</FormLabel>
										<FormMessage />
									</div>
								</FormItem>
							)}
						/>
					)}

					<Button type="submit" className="w-full" disabled={isDisabled}>
						{isLoading ? "Creating account..." : "Create Account"}
					</Button>

					{showLoginLink && (
						<p className="text-center text-sm text-muted-foreground">
							Already have an account?{" "}
							<a href="/login" className="text-primary hover:underline">
								Sign in
							</a>
						</p>
					)}
				</form>
			</Form>
		</div>
	);
}

function GoogleIcon({ className }: { className?: string }) {
	return (
		<svg className={className} viewBox="0 0 24 24" aria-hidden="true">
			<path
				d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
				fill="#4285F4"
			/>
			<path
				d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
				fill="#34A853"
			/>
			<path
				d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
				fill="#FBBC05"
			/>
			<path
				d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
				fill="#EA4335"
			/>
		</svg>
	);
}

function AppleIcon({ className }: { className?: string }) {
	return (
		<svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
			<path d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701" />
		</svg>
	);
}

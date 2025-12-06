"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { AlertTriangle, Trash2 } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
	AlertDialog,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
	AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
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
import { useIsMobile } from "@/hooks";
import { apiClient } from "@/lib/api";
import type { DeleteAccountFormValues, DeleteAccountProps } from "./delete-account.types";

/**
 * Delete account component with two-step confirmation.
 *
 * Features:
 * - Warning alert with destructive styling
 * - Explanation of what happens (7-day grace period)
 * - Step 1: Click "Delete Account" button
 * - Step 2: Dialog with email + password confirmation
 *
 * @example
 * ```tsx
 * <DeleteAccount
 *   userEmail="user@example.com"
 *   onDeleted={() => window.location.href = '/'}
 * />
 * ```
 */
export function DeleteAccount({ userEmail, onDeleted }: DeleteAccountProps) {
	const [dialogOpen, setDialogOpen] = useState(false);
	const [isDeleting, setIsDeleting] = useState(false);
	const isMobile = useIsMobile();

	const deleteSchema = z.object({
		email: z
			.string()
			.email("Please enter a valid email")
			.refine((email) => email.toLowerCase() === userEmail.toLowerCase(), {
				message: "Email doesn't match your account",
			}),
		password: z.string().min(1, "Password is required"),
	});

	const form = useForm<DeleteAccountFormValues>({
		resolver: zodResolver(deleteSchema),
		defaultValues: {
			email: "",
			password: "",
		},
	});

	const handleDelete = async (values: DeleteAccountFormValues) => {
		setIsDeleting(true);

		try {
			// Use api directly for DELETE with body
			await apiClient.post("/users/account/delete", {
				password: values.password,
			});

			toast.success("Account scheduled for deletion", {
				description: "Your account will be permanently deleted in 7 days.",
			});

			setDialogOpen(false);
			onDeleted?.();
		} catch (error) {
			const message = error instanceof Error ? error.message : "Failed to delete account";
			toast.error("Deletion failed", {
				description: message,
			});
		} finally {
			setIsDeleting(false);
		}
	};

	return (
		<div className="space-y-4">
			<Alert variant="destructive" className="bg-destructive/10">
				<AlertTriangle className="h-4 w-4" />
				<AlertTitle>Warning</AlertTitle>
				<AlertDescription>
					This action cannot be undone. Your account will enter a 7-day grace period during which
					you can recover it by logging in. After 7 days, all your data will be permanently deleted.
				</AlertDescription>
			</Alert>

			<div className="text-sm text-muted-foreground">
				<p className="font-medium mb-2">What will be deleted:</p>
				<ul className="list-disc list-inside space-y-1">
					<li>Your profile and account information</li>
					<li>All learning progress and statistics</li>
					<li>Exercise history and responses</li>
					<li>Achievements and badges</li>
					<li>All settings and preferences</li>
				</ul>
			</div>

			<AlertDialog open={dialogOpen} onOpenChange={setDialogOpen}>
				<AlertDialogTrigger asChild>
					<Button variant="destructive" className={isMobile ? "h-12 w-full" : "min-w-[140px]"}>
						<Trash2 className="mr-2 h-4 w-4" />
						Delete Account
					</Button>
				</AlertDialogTrigger>
				<AlertDialogContent>
					<AlertDialogHeader>
						<AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
						<AlertDialogDescription>
							This will permanently delete your account after a 7-day grace period. Please confirm
							by entering your email address and password.
						</AlertDialogDescription>
					</AlertDialogHeader>

					<Form {...form}>
						<form onSubmit={form.handleSubmit(handleDelete)} className="space-y-4">
							<FormField
								control={form.control}
								name="email"
								render={({ field }) => (
									<FormItem>
										<FormLabel>Confirm your email</FormLabel>
										<FormControl>
											<Input
												type="email"
												placeholder={userEmail}
												autoComplete="off"
												disabled={isDeleting}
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
												placeholder="Enter your password"
												autoComplete="current-password"
												disabled={isDeleting}
												{...field}
											/>
										</FormControl>
										<FormMessage />
									</FormItem>
								)}
							/>

							<AlertDialogFooter>
								<AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
								<Button type="submit" variant="destructive" disabled={isDeleting}>
									{isDeleting ? "Deleting..." : "Permanently Delete"}
								</Button>
							</AlertDialogFooter>
						</form>
					</Form>
				</AlertDialogContent>
			</AlertDialog>
		</div>
	);
}

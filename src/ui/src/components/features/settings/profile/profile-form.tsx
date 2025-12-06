"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { BadgeCheck, Camera, Pencil, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { useIsMobile } from "@/hooks";
import { apiClient } from "@/lib/api";
import { useSession } from "@/lib/auth";
import type { ProfileAvatarProps, ProfileFormProps, ProfileFormValues } from "./profile-form.types";

const profileSchema = z.object({
	name: z
		.string()
		.min(2, "Name must be at least 2 characters")
		.max(100, "Name must be at most 100 characters"),
});

/**
 * Get initials from a name
 */
function getInitials(name: string): string {
	if (!name) return "?";
	return name
		.split(" ")
		.map((part) => part[0])
		.join("")
		.toUpperCase()
		.slice(0, 2);
}

/**
 * Profile avatar with image and initials fallback
 */
export function ProfileAvatar({ image, name, size = 80, className }: ProfileAvatarProps) {
	const initials = getInitials(name);

	return (
		<Avatar className={className} style={{ width: size, height: size }}>
			{image ? <AvatarImage src={image} alt={name} loading="eager" fetchPriority="high" /> : null}
			<AvatarFallback
				className="bg-primary text-primary-foreground font-semibold"
				style={{ fontSize: size * 0.35 }}
				delayMs={0}
			>
				{initials}
			</AvatarFallback>
		</Avatar>
	);
}

/**
 * Section row component for two-column layout
 */
function FormSection({
	label,
	description,
	children,
}: {
	readonly label: string;
	readonly description?: string;
	readonly children: React.ReactNode;
}) {
	return (
		<div className="grid grid-cols-1 gap-4 py-8 sm:grid-cols-3 sm:gap-12 sm:items-center">
			<div>
				<h3 className="text-[13px] font-medium tracking-wide text-muted-foreground uppercase">
					{label}
				</h3>
				{description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
			</div>
			<div className="sm:col-span-2">{children}</div>
		</div>
	);
}

/**
 * Divider component
 */
function _Divider() {
	return <div className="border-t border-border" />;
}

/**
 * Profile form component for updating user profile information.
 *
 * Features:
 * - Avatar upload with image preview
 * - Display name field
 * - Email verification status badge
 * - Auto-save with toast notifications
 *
 * @example
 * ```tsx
 * <ProfileForm user={user} onSuccess={() => console.log('Updated!')} />
 * ```
 */
export function ProfileForm({ user: initialUser, onSuccess }: ProfileFormProps) {
	const isMobile = useIsMobile();
	const { data: session, refetch } = useSession();
	// Use session data if available, fall back to initial prop
	const user = session?.user ?? initialUser;

	const [isLoading, setIsLoading] = useState(false);
	const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
	const [avatarPreview, setAvatarPreview] = useState<string | null>(user.image ?? null);
	const [isAvatarModalOpen, setIsAvatarModalOpen] = useState(false);
	const fileInputRef = useRef<HTMLInputElement>(null);

	const form = useForm<ProfileFormValues>({
		resolver: zodResolver(profileSchema),
		defaultValues: {
			name: user.name || "",
		},
	});

	// Sync form and avatar when session data updates
	useEffect(() => {
		if (session?.user) {
			form.reset({ name: session.user.name || "" });
			setAvatarPreview(session.user.image ?? null);
		}
	}, [session?.user?.name, session?.user?.image, form, session?.user]);

	async function handleAvatarUpload(event: React.ChangeEvent<HTMLInputElement>) {
		const file = event.target.files?.[0];
		if (!file) return;

		// Validate file type
		const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"];
		if (!allowedTypes.includes(file.type)) {
			toast.error("Invalid file type", {
				description: "Please upload a JPEG, PNG, WebP, or GIF image.",
			});
			return;
		}

		// Validate file size (max 5MB)
		const maxSize = 5 * 1024 * 1024;
		if (file.size > maxSize) {
			toast.error("File too large", {
				description: "Maximum file size is 5MB.",
			});
			return;
		}

		setIsUploadingAvatar(true);

		try {
			const formData = new FormData();
			formData.append("avatar", file);

			const response = await fetch("/api/users/me/avatar", {
				method: "POST",
				body: formData,
				credentials: "include",
			});

			if (!response.ok) {
				const error = await response.json();
				throw new Error(error.error || "Failed to upload avatar");
			}

			const data = await response.json();
			setAvatarPreview(data.user.image);
			setIsAvatarModalOpen(false);

			toast.success("Avatar updated", {
				description: "Your profile picture has been updated.",
			});

			// Refresh session to update user data across the app
			refetch();
			onSuccess?.();
		} catch (error) {
			const message = error instanceof Error ? error.message : "Failed to upload avatar";
			toast.error("Upload failed", {
				description: message,
			});
		} finally {
			setIsUploadingAvatar(false);
			// Reset file input
			if (fileInputRef.current) {
				fileInputRef.current.value = "";
			}
		}
	}

	async function handleAvatarRemove() {
		setIsUploadingAvatar(true);

		try {
			const response = await fetch("/api/users/me/avatar", {
				method: "DELETE",
				credentials: "include",
			});

			if (!response.ok) {
				const error = await response.json();
				throw new Error(error.error || "Failed to remove avatar");
			}

			setAvatarPreview(null);
			setIsAvatarModalOpen(false);

			toast.success("Avatar removed", {
				description: "Your profile picture has been removed.",
			});

			// Refresh session to update user data across the app
			refetch();
			onSuccess?.();
		} catch (error) {
			const message = error instanceof Error ? error.message : "Failed to remove avatar";
			toast.error("Remove failed", {
				description: message,
			});
		} finally {
			setIsUploadingAvatar(false);
		}
	}

	async function onSubmit(values: ProfileFormValues) {
		setIsLoading(true);

		try {
			await apiClient.patch("/users/me", {
				name: values.name,
			});

			toast.success("Profile updated", {
				description: "Your profile information has been saved.",
			});

			// Refresh session to update user data across the app
			refetch();
			onSuccess?.();
		} catch (error) {
			const message = error instanceof Error ? error.message : "Failed to update profile";
			toast.error("Update failed", {
				description: message,
			});
		} finally {
			setIsLoading(false);
		}
	}

	return (
		<>
			{/* Avatar Modal */}
			<Dialog open={isAvatarModalOpen} onOpenChange={setIsAvatarModalOpen}>
				<DialogContent className="sm:max-w-md">
					<DialogHeader>
						<DialogTitle>Profile picture</DialogTitle>
						<DialogDescription>A picture helps people recognize you.</DialogDescription>
					</DialogHeader>
					<div className="flex flex-col items-center gap-6 py-4">
						<ProfileAvatar image={avatarPreview} name={user.name || ""} size={200} />
						<div className="flex gap-3">
							<input
								ref={fileInputRef}
								type="file"
								accept="image/jpeg,image/png,image/webp,image/gif"
								onChange={handleAvatarUpload}
								className="hidden"
								aria-label="Upload avatar"
							/>
							<Button
								type="button"
								variant="outline"
								onClick={() => fileInputRef.current?.click()}
								disabled={isUploadingAvatar}
							>
								<Pencil className="h-4 w-4 mr-2" />
								{isUploadingAvatar ? "Uploading..." : "Update"}
							</Button>
							{avatarPreview && (
								<Button
									type="button"
									variant="outline"
									onClick={handleAvatarRemove}
									disabled={isUploadingAvatar}
									className="text-destructive hover:text-destructive"
								>
									<Trash2 className="h-4 w-4 mr-2" />
									Delete
								</Button>
							)}
						</div>
						<p className="text-xs text-muted-foreground">JPEG, PNG, WebP or GIF. Max 5MB.</p>
					</div>
				</DialogContent>
			</Dialog>

			<Form {...form}>
				<form onSubmit={form.handleSubmit(onSubmit)} className="divide-y divide-border">
					{/* Profile Picture Section */}
					<FormSection label="Photo" description="Shown on your profile">
						<div
							className={isMobile ? "flex flex-col items-center gap-4" : "flex items-center gap-5"}
						>
							<button
								type="button"
								onClick={() => setIsAvatarModalOpen(true)}
								className="group relative shrink-0 cursor-pointer"
							>
								<ProfileAvatar
									image={avatarPreview}
									name={user.name || ""}
									size={isMobile ? 120 : 80}
									className="transition-opacity group-hover:opacity-80"
								/>
								<span
									className={`absolute bottom-0 right-0 flex items-center justify-center rounded-full bg-primary text-primary-foreground shadow-sm border-2 border-background transition-transform group-hover:scale-110 ${isMobile ? "h-10 w-10" : "h-8 w-8"}`}
								>
									<Camera className={isMobile ? "h-5 w-5" : "h-4 w-4"} />
								</span>
							</button>
							{avatarPreview && (
								<Button
									type="button"
									variant="ghost"
									size="sm"
									onClick={handleAvatarRemove}
									disabled={isUploadingAvatar}
									className="text-destructive hover:text-destructive hover:bg-destructive/10"
								>
									<Trash2 className="h-4 w-4 mr-1.5" />
									Delete
								</Button>
							)}
						</div>
					</FormSection>

					{/* Name Field */}
					<FormSection label="Name" description="Shown publicly">
						<FormField
							control={form.control}
							name="name"
							render={({ field }) => (
								<FormItem>
									<FormControl>
										<Input
											placeholder="Enter your name"
											disabled={isLoading}
											className={isMobile ? "h-12" : "max-w-md"}
											{...field}
										/>
									</FormControl>
									<FormMessage />
								</FormItem>
							)}
						/>
					</FormSection>

					{/* Email Field */}
					<FormSection label="Email" description="For login and notifications">
						<div className={isMobile ? "relative" : "relative max-w-md"}>
							<Input
								value={user.email}
								disabled
								className={isMobile ? "h-12 bg-muted/50 pr-28" : "bg-muted/50 pr-28"}
							/>
							{user.emailVerified ? (
								<span className="absolute right-3 top-1/2 -translate-y-1/2 inline-flex items-center gap-1.5 text-xs font-medium text-primary">
									<BadgeCheck className="h-4 w-4" />
									Verified
								</span>
							) : (
								<span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">
									Unverified
								</span>
							)}
						</div>
					</FormSection>

					{/* Member Since */}
					{user.createdAt && (
						<FormSection label="Member since">
							<p className="text-sm text-foreground">
								{new Date(user.createdAt).toLocaleDateString("en-US", {
									year: "numeric",
									month: "long",
									day: "numeric",
								})}
							</p>
						</FormSection>
					)}

					{/* Action Button */}
					<div className={isMobile ? "pt-8" : "flex justify-end pt-8"}>
						<Button
							type="submit"
							disabled={isLoading || !form.formState.isDirty}
							className={isMobile ? "h-12 w-full" : "min-w-[140px]"}
						>
							{isLoading ? "Saving..." : "Save changes"}
						</Button>
					</div>
				</form>
			</Form>
		</>
	);
}

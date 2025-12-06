"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Copy, Download, Key, ShieldCheck, ShieldOff } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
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
	FormField,
	FormItem,
	FormLabel,
	FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { useIsMobile } from "@/hooks";
import { cn } from "@/lib/utils";
import type {
	BackupCodesDialogProps,
	TwoFactorProps,
	TwoFactorSetupDialogProps,
	TwoFactorStatus,
} from "./two-factor.types";

const verifyCodeSchema = z.object({
	code: z.string().length(6, "Code must be 6 digits"),
});

const disableSchema = z.object({
	password: z.string().min(1, "Password is required"),
});

/**
 * Mock QR code placeholder (in real app, this would come from the API)
 */
const MOCK_QR_CODE =
	"data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIyMDAiIGhlaWdodD0iMjAwIj48cmVjdCB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgZmlsbD0iI2YwZjBmMCIvPjx0ZXh0IHg9IjEwMCIgeT0iMTAwIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBkeT0iLjNlbSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTQiIGZpbGw9IiM2NjYiPlFSIENvZGUgUGxhY2Vob2xkZXI8L3RleHQ+PC9zdmc+";
const MOCK_SECRET = "JBSW Y3DP EHPK 3PXP";
const MOCK_BACKUP_CODES = [
	"a1b2c3d4",
	"e5f6g7h8",
	"i9j0k1l2",
	"m3n4o5p6",
	"q7r8s9t0",
	"u1v2w3x4",
	"y5z6a7b8",
	"c9d0e1f2",
];

/**
 * Backup codes dialog component
 */
function BackupCodesDialog({ open, onOpenChange, codes }: BackupCodesDialogProps) {
	const handleCopy = () => {
		navigator.clipboard.writeText(codes.join("\n"));
		toast.success("Copied", { description: "Backup codes copied to clipboard" });
	};

	const handleDownload = () => {
		const content = `Ponderless Backup Codes\n${"=".repeat(30)}\n\n${codes.join("\n")}\n\nKeep these codes safe. Each code can only be used once.`;
		const blob = new Blob([content], { type: "text/plain" });
		const url = URL.createObjectURL(blob);
		const a = document.createElement("a");
		a.href = url;
		a.download = "ponderless-backup-codes.txt";
		a.click();
		URL.revokeObjectURL(url);
		toast.success("Downloaded", { description: "Backup codes saved to file" });
	};

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent>
				<DialogHeader>
					<DialogTitle>Backup Codes</DialogTitle>
					<DialogDescription>
						Save these backup codes in a safe place. You can use them to access your account if you
						lose your authenticator device.
					</DialogDescription>
				</DialogHeader>

				<div className="grid grid-cols-2 gap-2 p-4 bg-muted rounded-lg font-mono text-sm">
					{codes.map((code) => (
						<div key={code} className="px-2 py-1">
							{code}
						</div>
					))}
				</div>

				<DialogFooter className="gap-2 sm:gap-0">
					<Button variant="outline" onClick={handleCopy}>
						<Copy className="mr-2 h-4 w-4" />
						Copy
					</Button>
					<Button onClick={handleDownload}>
						<Download className="mr-2 h-4 w-4" />
						Download
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}

/**
 * Two-factor setup dialog component
 */
function TwoFactorSetupDialog({ open, onOpenChange, onComplete }: TwoFactorSetupDialogProps) {
	const [step, setStep] = useState<"scan" | "verify" | "backup">("scan");
	const [isLoading, setIsLoading] = useState(false);

	const form = useForm({
		resolver: zodResolver(verifyCodeSchema),
		defaultValues: { code: "" },
	});

	const handleVerify = async (values: { code: string }) => {
		setIsLoading(true);

		// Simulate API call
		await new Promise((resolve) => setTimeout(resolve, 1000));

		// In real app, verify the code with the API
		if (values.code === "123456" || values.code.length === 6) {
			setStep("backup");
		} else {
			form.setError("code", { message: "Invalid code" });
		}

		setIsLoading(false);
	};

	const handleComplete = () => {
		onComplete();
		onOpenChange(false);
		setStep("scan");
		form.reset();
		toast.success("2FA enabled", { description: "Two-factor authentication is now active" });
	};

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="sm:max-w-md">
				<DialogHeader>
					<DialogTitle>
						{step === "scan" && "Set up two-factor authentication"}
						{step === "verify" && "Verify your device"}
						{step === "backup" && "Save your backup codes"}
					</DialogTitle>
					<DialogDescription>
						{step === "scan" && "Scan the QR code with your authenticator app"}
						{step === "verify" && "Enter the 6-digit code from your authenticator app"}
						{step === "backup" && "Store these codes safely - they're your backup"}
					</DialogDescription>
				</DialogHeader>

				{step === "scan" && (
					<div className="space-y-4">
						<div className="flex justify-center">
							<img
								src={MOCK_QR_CODE}
								alt="QR Code for authenticator app"
								className="w-48 h-48 rounded-lg border"
							/>
						</div>
						<div className="text-center space-y-2">
							<p className="text-sm text-muted-foreground">Can't scan? Enter this code manually:</p>
							<code className="px-3 py-1 bg-muted rounded text-sm font-mono">{MOCK_SECRET}</code>
						</div>
						<DialogFooter>
							<Button onClick={() => setStep("verify")} className="w-full">
								Continue
							</Button>
						</DialogFooter>
					</div>
				)}

				{step === "verify" && (
					<Form {...form}>
						<form onSubmit={form.handleSubmit(handleVerify)} className="space-y-4">
							<FormField
								control={form.control}
								name="code"
								render={({ field }) => (
									<FormItem className="flex flex-col items-center">
										<FormLabel className="sr-only">Verification Code</FormLabel>
										<FormControl>
											<InputOTP maxLength={6} {...field}>
												<InputOTPGroup>
													<InputOTPSlot index={0} />
													<InputOTPSlot index={1} />
													<InputOTPSlot index={2} />
													<InputOTPSlot index={3} />
													<InputOTPSlot index={4} />
													<InputOTPSlot index={5} />
												</InputOTPGroup>
											</InputOTP>
										</FormControl>
										<FormMessage />
									</FormItem>
								)}
							/>
							<DialogFooter className="gap-2 sm:gap-0">
								<Button type="button" variant="outline" onClick={() => setStep("scan")}>
									Back
								</Button>
								<Button type="submit" disabled={isLoading}>
									{isLoading ? "Verifying..." : "Verify"}
								</Button>
							</DialogFooter>
						</form>
					</Form>
				)}

				{step === "backup" && (
					<div className="space-y-4">
						<div className="grid grid-cols-2 gap-2 p-4 bg-muted rounded-lg font-mono text-sm">
							{MOCK_BACKUP_CODES.map((code) => (
								<div key={code} className="px-2 py-1">
									{code}
								</div>
							))}
						</div>
						<p className="text-sm text-muted-foreground text-center">
							Each code can only be used once. Keep them safe!
						</p>
						<DialogFooter>
							<Button onClick={handleComplete} className="w-full">
								I've saved my codes
							</Button>
						</DialogFooter>
					</div>
				)}
			</DialogContent>
		</Dialog>
	);
}

/**
 * Two-factor authentication management component.
 *
 * Features:
 * - Enable/disable 2FA
 * - QR code setup flow
 * - Backup codes generation and display
 * - Password confirmation for disabling
 *
 * @example
 * ```tsx
 * <TwoFactor
 *   initialStatus={{ enabled: false, backupCodesRemaining: 0 }}
 *   onStatusChange={(enabled) => console.log('2FA:', enabled)}
 * />
 * ```
 */
export function TwoFactor({ initialStatus, onStatusChange }: TwoFactorProps) {
	const isMobile = useIsMobile();
	const [status, setStatus] = useState<TwoFactorStatus>(
		initialStatus || { enabled: false, backupCodesRemaining: 0 }
	);
	const [setupOpen, setSetupOpen] = useState(false);
	const [disableOpen, setDisableOpen] = useState(false);
	const [backupCodesOpen, setBackupCodesOpen] = useState(false);
	const [isDisabling, setIsDisabling] = useState(false);

	const disableForm = useForm({
		resolver: zodResolver(disableSchema),
		defaultValues: { password: "" },
	});

	const handleEnable = () => {
		setSetupOpen(true);
	};

	const handleSetupComplete = () => {
		setStatus({ enabled: true, backupCodesRemaining: 8 });
		onStatusChange?.(true);
	};

	const handleDisable = async (_values: { password: string }) => {
		setIsDisabling(true);

		// Simulate API call
		await new Promise((resolve) => setTimeout(resolve, 1000));

		setStatus({ enabled: false, backupCodesRemaining: 0 });
		onStatusChange?.(false);
		setDisableOpen(false);
		disableForm.reset();
		toast.success("2FA disabled", { description: "Two-factor authentication has been turned off" });

		setIsDisabling(false);
	};

	const handleRegenerateCodes = () => {
		setBackupCodesOpen(true);
		setStatus((prev) => ({ ...prev, backupCodesRemaining: 8 }));
		toast.success("Codes regenerated", { description: "New backup codes have been generated" });
	};

	return (
		<>
			<div className="space-y-6">
				<div className="flex items-start justify-between">
					<div className="space-y-1">
						{status.enabled ? (
							<span className="inline-flex items-center gap-1.5 text-sm font-medium text-primary">
								<ShieldCheck className="h-4 w-4" />
								Enabled
							</span>
						) : (
							<span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
								<ShieldOff className="h-4 w-4" />
								Disabled
							</span>
						)}
					</div>
				</div>

				{status.enabled ? (
					<div className="space-y-6">
						<p className="text-sm text-foreground">
							Your account is protected with two-factor authentication.
						</p>

						<div className="flex items-center justify-between py-4 border-t border-border">
							<div className="space-y-1">
								<div className="flex items-center gap-2">
									<Key className="h-4 w-4 text-muted-foreground" />
									<span className="text-sm font-medium">Backup codes</span>
								</div>
								<p className="text-xs text-muted-foreground">
									{status.backupCodesRemaining} codes remaining
								</p>
							</div>
							<Button variant="outline" size="sm" onClick={handleRegenerateCodes}>
								Regenerate
							</Button>
						</div>

						<Button
							variant="ghost"
							size="sm"
							onClick={() => setDisableOpen(true)}
							className="text-destructive hover:text-destructive hover:bg-destructive/10"
						>
							Disable 2FA
						</Button>
					</div>
				) : (
					<div className="space-y-4">
						<p className="text-sm text-muted-foreground max-w-md">
							Add an extra layer of security by requiring a verification code from your
							authenticator app.
						</p>
						<div className={cn("max-w-md", !isMobile && "flex justify-end")}>
							<Button onClick={handleEnable} className={isMobile ? "h-12 w-full" : "min-w-[140px]"}>
								Enable 2FA
							</Button>
						</div>
					</div>
				)}
			</div>

			<TwoFactorSetupDialog
				open={setupOpen}
				onOpenChange={setSetupOpen}
				onComplete={handleSetupComplete}
			/>

			<BackupCodesDialog
				open={backupCodesOpen}
				onOpenChange={setBackupCodesOpen}
				codes={MOCK_BACKUP_CODES}
			/>

			<Dialog open={disableOpen} onOpenChange={setDisableOpen}>
				<DialogContent>
					<DialogHeader>
						<DialogTitle>Disable Two-Factor Authentication</DialogTitle>
						<DialogDescription>
							Enter your password to confirm disabling 2FA. This will make your account less secure.
						</DialogDescription>
					</DialogHeader>
					<Form {...disableForm}>
						<form onSubmit={disableForm.handleSubmit(handleDisable)} className="space-y-4">
							<FormField
								control={disableForm.control}
								name="password"
								render={({ field }) => (
									<FormItem>
										<FormLabel>Password</FormLabel>
										<FormControl>
											<Input
												type="password"
												placeholder="Enter your password"
												disabled={isDisabling}
												{...field}
											/>
										</FormControl>
										<FormMessage />
									</FormItem>
								)}
							/>
							<DialogFooter>
								<Button type="button" variant="outline" onClick={() => setDisableOpen(false)}>
									Cancel
								</Button>
								<Button type="submit" variant="destructive" disabled={isDisabling}>
									{isDisabling ? "Disabling..." : "Disable 2FA"}
								</Button>
							</DialogFooter>
						</form>
					</Form>
				</DialogContent>
			</Dialog>
		</>
	);
}

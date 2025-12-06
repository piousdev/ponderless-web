import { Resend } from "resend";

const FROM_EMAIL = process.env.FROM_EMAIL || "noreply@ponderless.app";
const APP_NAME = "Ponderless";

// Lazy initialization to avoid errors when API key is not set
let resend: Resend | null = null;

function getResendClient(): Resend {
	if (!resend) {
		resend = new Resend(process.env.RESEND_API_KEY);
	}
	return resend;
}

export interface SendEmailOptions {
	to: string;
	subject: string;
	text?: string;
	html?: string;
}

/**
 * Send an email using Resend.
 * Logs to console in development mode or if RESEND_API_KEY is not set.
 */
export async function sendEmail(options: SendEmailOptions): Promise<void> {
	const { to, subject, text, html } = options;

	const isDevelopment = process.env.NODE_ENV !== "production";

	// Dev mode: log to console instead of sending real emails
	if (isDevelopment || !process.env.RESEND_API_KEY) {
		console.log("=== EMAIL (dev mode) ===");
		console.log(`To: ${to}`);
		console.log(`Subject: ${subject}`);
		console.log(`Body: ${text || html}`);
		console.log("========================");
		return;
	}

	const client = getResendClient();

	// Resend requires at least text or html
	const emailContent = html ? { html } : { text: text || "" };

	const { error } = await client.emails.send({
		from: FROM_EMAIL,
		to,
		subject,
		...emailContent,
	});

	if (error) {
		console.error("Failed to send email:", error);
		throw new Error(`Failed to send email: ${error.message}`);
	}
}

/**
 * Send email verification email.
 */
export async function sendVerificationEmail(to: string, url: string): Promise<void> {
	await sendEmail({
		to,
		subject: `Verify your ${APP_NAME} email`,
		html: `
			<h2>Welcome to ${APP_NAME}!</h2>
			<p>Click the link below to verify your email address:</p>
			<p><a href="${url}">Verify Email</a></p>
			<p>Or copy this link: ${url}</p>
			<p>This link expires in 1 hour.</p>
		`,
		text: `Welcome to ${APP_NAME}! Verify your email: ${url}`,
	});
}

/**
 * Send password reset email.
 */
export async function sendPasswordResetEmail(to: string, url: string): Promise<void> {
	await sendEmail({
		to,
		subject: `Reset your ${APP_NAME} password`,
		html: `
			<h2>Password Reset</h2>
			<p>Click the link below to reset your password:</p>
			<p><a href="${url}">Reset Password</a></p>
			<p>Or copy this link: ${url}</p>
			<p>This link expires in 1 hour. If you didn't request this, ignore this email.</p>
		`,
		text: `Reset your ${APP_NAME} password: ${url}`,
	});
}

/**
 * Send two-factor authentication OTP email.
 */
export async function sendTwoFactorOTPEmail(to: string, otp: string): Promise<void> {
	await sendEmail({
		to,
		subject: `Your ${APP_NAME} verification code`,
		html: `
			<h2>Two-Factor Authentication</h2>
			<p>Your verification code is:</p>
			<h1 style="font-size: 32px; letter-spacing: 4px; font-family: monospace;">${otp}</h1>
			<p>This code expires in 5 minutes.</p>
			<p>If you didn't request this code, please secure your account immediately.</p>
		`,
		text: `Your ${APP_NAME} verification code: ${otp} (expires in 5 minutes)`,
	});
}

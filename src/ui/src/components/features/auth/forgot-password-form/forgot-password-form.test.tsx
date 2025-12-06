import { afterEach, describe, expect, it } from "bun:test";
import { cleanup, render, screen } from "@testing-library/react";
import { ForgotPasswordForm } from "./forgot-password-form";

afterEach(cleanup);

describe("ForgotPasswordForm", () => {
	it("renders email field", () => {
		render(<ForgotPasswordForm />);
		expect(screen.getByLabelText("Email")).toBeDefined();
	});

	it("renders send reset link button", () => {
		render(<ForgotPasswordForm />);
		expect(screen.getByRole("button", { name: "Send Reset Link" })).toBeDefined();
	});

	it("renders login link by default", () => {
		render(<ForgotPasswordForm />);
		expect(screen.getByText("Sign in")).toBeDefined();
	});

	it("hides login link when showLoginLink is false", () => {
		render(<ForgotPasswordForm showLoginLink={false} />);
		expect(screen.queryByText("Sign in")).toBeNull();
	});

	it("login link points to /login", () => {
		render(<ForgotPasswordForm />);
		const link = screen.getByText("Sign in");
		expect(link.getAttribute("href")).toBe("/login");
	});

	it("has correct autocomplete attribute", () => {
		render(<ForgotPasswordForm />);
		expect(screen.getByPlaceholderText("you@example.com").getAttribute("autocomplete")).toBe(
			"email"
		);
	});
});

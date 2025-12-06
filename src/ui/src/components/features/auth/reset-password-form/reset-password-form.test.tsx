import { afterEach, describe, expect, it } from "bun:test";
import { cleanup, render, screen } from "@testing-library/react";
import { ResetPasswordForm } from "./reset-password-form";

afterEach(cleanup);

describe("ResetPasswordForm", () => {
	it("renders password fields", () => {
		render(<ResetPasswordForm token="test-token" />);
		expect(screen.getByLabelText("New Password")).toBeDefined();
		expect(screen.getByLabelText("Confirm Password")).toBeDefined();
	});

	it("renders reset password button", () => {
		render(<ResetPasswordForm token="test-token" />);
		expect(screen.getByRole("button", { name: "Reset Password" })).toBeDefined();
	});

	it("renders back to sign in link", () => {
		render(<ResetPasswordForm token="test-token" />);
		expect(screen.getByText("Back to sign in")).toBeDefined();
	});

	it("back to sign in link points to /login", () => {
		render(<ResetPasswordForm token="test-token" />);
		const link = screen.getByText("Back to sign in");
		expect(link.getAttribute("href")).toBe("/login");
	});

	it("has correct autocomplete attributes", () => {
		render(<ResetPasswordForm token="test-token" />);
		expect(screen.getByPlaceholderText("Create a new password").getAttribute("autocomplete")).toBe(
			"new-password"
		);
		expect(
			screen.getByPlaceholderText("Confirm your new password").getAttribute("autocomplete")
		).toBe("new-password");
	});
});

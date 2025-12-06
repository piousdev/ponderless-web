import { afterEach, describe, expect, it } from "bun:test";
import { cleanup, render, screen } from "@testing-library/react";
import { RegisterForm } from "./register-form";

afterEach(cleanup);

describe("RegisterForm", () => {
	it("renders all form fields", () => {
		render(<RegisterForm />);
		expect(screen.getByLabelText("Name")).toBeDefined();
		expect(screen.getByLabelText("Email")).toBeDefined();
		expect(screen.getByLabelText("Password")).toBeDefined();
		expect(screen.getByLabelText("Confirm Password")).toBeDefined();
	});

	it("renders create account button", () => {
		render(<RegisterForm />);
		expect(screen.getByRole("button", { name: "Create Account" })).toBeDefined();
	});

	it("renders login link by default", () => {
		render(<RegisterForm />);
		expect(screen.getByText("Sign in")).toBeDefined();
	});

	it("hides login link when showLoginLink is false", () => {
		render(<RegisterForm showLoginLink={false} />);
		expect(screen.queryByText("Sign in")).toBeNull();
	});

	it("login link points to /login", () => {
		render(<RegisterForm />);
		const link = screen.getByText("Sign in");
		expect(link.getAttribute("href")).toBe("/login");
	});

	it("has correct autocomplete attributes", () => {
		render(<RegisterForm />);
		expect(screen.getByPlaceholderText("Your name").getAttribute("autocomplete")).toBe("name");
		expect(screen.getByPlaceholderText("you@example.com").getAttribute("autocomplete")).toBe(
			"email"
		);
		expect(screen.getByPlaceholderText("Create a password").getAttribute("autocomplete")).toBe(
			"new-password"
		);
		expect(screen.getByPlaceholderText("Confirm your password").getAttribute("autocomplete")).toBe(
			"new-password"
		);
	});

	describe("social login", () => {
		it("renders Google and Apple login buttons by default", () => {
			render(<RegisterForm />);
			expect(screen.getByRole("button", { name: /continue with google/i })).toBeDefined();
			expect(screen.getByRole("button", { name: /continue with apple/i })).toBeDefined();
		});

		it("hides social login buttons when showSocialLogin is false", () => {
			render(<RegisterForm showSocialLogin={false} />);
			expect(screen.queryByRole("button", { name: /continue with google/i })).toBeNull();
			expect(screen.queryByRole("button", { name: /continue with apple/i })).toBeNull();
		});

		it("renders separator when social login is shown", () => {
			render(<RegisterForm />);
			expect(screen.getByText("Or continue with email")).toBeDefined();
		});

		it("hides separator when social login is hidden", () => {
			render(<RegisterForm showSocialLogin={false} />);
			expect(screen.queryByText("Or continue with email")).toBeNull();
		});
	});

	describe("terms checkbox", () => {
		it("renders terms checkbox by default", () => {
			render(<RegisterForm />);
			expect(screen.getByText("Terms of Service")).toBeDefined();
			expect(screen.getByText("Privacy Policy")).toBeDefined();
		});

		it("hides terms checkbox when showTermsCheckbox is false", () => {
			render(<RegisterForm showTermsCheckbox={false} />);
			expect(screen.queryByText("Terms of Service")).toBeNull();
			expect(screen.queryByText("Privacy Policy")).toBeNull();
		});

		it("uses custom terms URL when provided", () => {
			render(<RegisterForm termsUrl="/custom-terms" />);
			const link = screen.getByText("Terms of Service");
			expect(link.getAttribute("href")).toBe("/custom-terms");
		});

		it("uses custom privacy URL when provided", () => {
			render(<RegisterForm privacyUrl="/custom-privacy" />);
			const link = screen.getByText("Privacy Policy");
			expect(link.getAttribute("href")).toBe("/custom-privacy");
		});

		it("uses default /terms and /privacy URLs", () => {
			render(<RegisterForm />);
			const termsLink = screen.getByText("Terms of Service");
			const privacyLink = screen.getByText("Privacy Policy");
			expect(termsLink.getAttribute("href")).toBe("/terms");
			expect(privacyLink.getAttribute("href")).toBe("/privacy");
		});
	});
});

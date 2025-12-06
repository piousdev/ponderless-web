import { afterEach, describe, expect, it } from "bun:test";
import { cleanup, render, screen } from "@testing-library/react";
import { LoginForm } from "./login-form";

afterEach(cleanup);

describe("LoginForm", () => {
	it("renders email and password fields", () => {
		render(<LoginForm />);
		expect(screen.getByLabelText("Email")).toBeDefined();
		expect(screen.getByLabelText("Password")).toBeDefined();
	});

	it("renders sign in button", () => {
		render(<LoginForm />);
		expect(screen.getByRole("button", { name: "Sign In" })).toBeDefined();
	});

	it("renders remember me checkbox by default", () => {
		render(<LoginForm />);
		expect(screen.getByLabelText("Remember me")).toBeDefined();
	});

	it("hides remember me when showRememberMe is false", () => {
		render(<LoginForm showRememberMe={false} />);
		expect(screen.queryByLabelText("Remember me")).toBeNull();
	});

	it("renders forgot password link by default", () => {
		render(<LoginForm />);
		expect(screen.getByText("Forgot password?")).toBeDefined();
	});

	it("hides forgot password link when showForgotPassword is false", () => {
		render(<LoginForm showForgotPassword={false} />);
		expect(screen.queryByText("Forgot password?")).toBeNull();
	});

	it("renders register link by default", () => {
		render(<LoginForm />);
		expect(screen.getByText("Sign up")).toBeDefined();
	});

	it("hides register link when showRegisterLink is false", () => {
		render(<LoginForm showRegisterLink={false} />);
		expect(screen.queryByText("Sign up")).toBeNull();
	});

	it("forgot password link points to /forgot-password", () => {
		render(<LoginForm />);
		const link = screen.getByText("Forgot password?");
		expect(link.getAttribute("href")).toBe("/forgot-password");
	});

	it("register link points to /register", () => {
		render(<LoginForm />);
		const link = screen.getByText("Sign up");
		expect(link.getAttribute("href")).toBe("/register");
	});

	describe("social login", () => {
		it("renders Google and Apple login buttons by default", () => {
			render(<LoginForm />);
			expect(screen.getByRole("button", { name: /continue with google/i })).toBeDefined();
			expect(screen.getByRole("button", { name: /continue with apple/i })).toBeDefined();
		});

		it("hides social login buttons when showSocialLogin is false", () => {
			render(<LoginForm showSocialLogin={false} />);
			expect(screen.queryByRole("button", { name: /continue with google/i })).toBeNull();
			expect(screen.queryByRole("button", { name: /continue with apple/i })).toBeNull();
		});

		it("renders separator when social login is shown", () => {
			render(<LoginForm />);
			expect(screen.getByText("Or continue with email")).toBeDefined();
		});

		it("hides separator when social login is hidden", () => {
			render(<LoginForm showSocialLogin={false} />);
			expect(screen.queryByText("Or continue with email")).toBeNull();
		});
	});
});

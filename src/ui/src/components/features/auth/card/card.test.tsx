import { afterEach, describe, expect, it } from "bun:test";
import { cleanup, render, screen } from "@testing-library/react";
import { Card } from "./card";

afterEach(cleanup);

describe("Card", () => {
	it("renders title", () => {
		render(<Card title="Sign In">Content</Card>);
		expect(screen.getByText("Sign In")).toBeDefined();
	});

	it("renders description when provided", () => {
		render(
			<Card title="Sign In" description="Enter your credentials">
				Content
			</Card>
		);
		expect(screen.getByText("Enter your credentials")).toBeDefined();
	});

	it("renders children", () => {
		render(
			<Card title="Sign In">
				<div data-testid="content">Form content</div>
			</Card>
		);
		expect(screen.getByTestId("content")).toBeDefined();
	});

	it("renders footer when provided", () => {
		render(
			<Card title="Sign In" footer={<span>Footer content</span>}>
				Content
			</Card>
		);
		expect(screen.getByText("Footer content")).toBeDefined();
	});

	it("renders logo by default", () => {
		render(<Card title="Sign In">Content</Card>);
		expect(screen.getByText("Ponderless")).toBeDefined();
	});

	it("hides logo when showLogo is false", () => {
		render(
			<Card title="Sign In" showLogo={false}>
				Content
			</Card>
		);
		expect(screen.queryByText("Ponderless")).toBeNull();
	});
});

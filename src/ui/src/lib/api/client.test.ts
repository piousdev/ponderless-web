import { afterEach, beforeEach, describe, expect, it, mock } from "bun:test";
import { ApiClientError, api, apiClient } from "./client";

// Type helper to mock fetch without full signature compliance
const mockFetch = (impl: () => Promise<Response>) => {
	globalThis.fetch = mock(impl) as unknown as typeof fetch;
};

describe("api client", () => {
	const originalFetch = globalThis.fetch;

	beforeEach(() => {
		// Reset fetch mock before each test
		mockFetch(() => Promise.resolve(new Response()));
	});

	afterEach(() => {
		globalThis.fetch = originalFetch;
	});

	describe("api function", () => {
		it("makes GET request with correct headers", async () => {
			const mockResponse = { success: true, data: { id: 1 } };
			mockFetch(() =>
				Promise.resolve(
					new Response(JSON.stringify(mockResponse), {
						headers: { "content-type": "application/json" },
					})
				)
			);

			const result = await api<{ id: number }>("/test");

			expect(fetch).toHaveBeenCalledWith(
				expect.stringContaining("/test"),
				expect.objectContaining({
					method: "GET",
					credentials: "include",
					headers: expect.objectContaining({
						"Content-Type": "application/json",
						Accept: "application/json",
					}),
				})
			);
			expect(result).toEqual({ id: 1 });
		});

		it("makes POST request with body", async () => {
			const mockResponse = { success: true, data: { id: 1, name: "test" } };
			mockFetch(() =>
				Promise.resolve(
					new Response(JSON.stringify(mockResponse), {
						headers: { "content-type": "application/json" },
					})
				)
			);

			const body = { name: "test" };
			await api("/test", { method: "POST", body });

			expect(fetch).toHaveBeenCalledWith(
				expect.stringContaining("/test"),
				expect.objectContaining({
					method: "POST",
					body: JSON.stringify(body),
				})
			);
		});

		it("appends query parameters to URL", async () => {
			const mockResponse = { success: true, data: [] };
			mockFetch(() =>
				Promise.resolve(
					new Response(JSON.stringify(mockResponse), {
						headers: { "content-type": "application/json" },
					})
				)
			);

			await api("/search", { params: { q: "test", page: 1 } });

			// Access the mock's call args
			const mockFn = fetch as unknown as ReturnType<typeof mock>;
			const callArgs = mockFn.mock.calls[0];
			if (!callArgs) throw new Error("No call args found");
			const url = callArgs[0] as string;
			expect(url).toContain("q=test");
			expect(url).toContain("page=1");
		});

		it("throws ApiClientError on non-ok response", async () => {
			const errorResponse = { success: false, error: "Not found", code: "NOT_FOUND" };
			mockFetch(() =>
				Promise.resolve(
					new Response(JSON.stringify(errorResponse), {
						status: 404,
						headers: { "content-type": "application/json" },
					})
				)
			);

			try {
				await api("/test");
				expect.unreachable("Should have thrown");
			} catch (error) {
				expect(error).toBeInstanceOf(ApiClientError);
				expect((error as ApiClientError).status).toBe(404);
				expect((error as ApiClientError).code).toBe("NOT_FOUND");
				expect((error as ApiClientError).message).toBe("Not found");
			}
		});

		it("handles non-wrapped response data", async () => {
			const mockData = { id: 1, name: "test" };
			mockFetch(() =>
				Promise.resolve(
					new Response(JSON.stringify(mockData), {
						headers: { "content-type": "application/json" },
					})
				)
			);

			const result = await api<{ id: number; name: string }>("/test");
			expect(result).toEqual(mockData);
		});

		it("handles 204 No Content response", async () => {
			mockFetch(() =>
				Promise.resolve(
					new Response(null, {
						status: 204,
						headers: {},
					})
				)
			);

			const result = await api("/test", { method: "DELETE" });
			expect(result).toBeUndefined();
		});
	});

	describe("apiClient convenience methods", () => {
		it("get method uses GET", async () => {
			const mockResponse = { data: [] };
			mockFetch(() =>
				Promise.resolve(
					new Response(JSON.stringify(mockResponse), {
						headers: { "content-type": "application/json" },
					})
				)
			);

			await apiClient.get("/test");

			expect(fetch).toHaveBeenCalledWith(
				expect.anything(),
				expect.objectContaining({ method: "GET" })
			);
		});

		it("post method uses POST with body", async () => {
			const mockResponse = { data: { id: 1 } };
			mockFetch(() =>
				Promise.resolve(
					new Response(JSON.stringify(mockResponse), {
						headers: { "content-type": "application/json" },
					})
				)
			);

			await apiClient.post("/test", { name: "test" });

			expect(fetch).toHaveBeenCalledWith(
				expect.anything(),
				expect.objectContaining({
					method: "POST",
					body: JSON.stringify({ name: "test" }),
				})
			);
		});

		it("delete method uses DELETE", async () => {
			mockFetch(() =>
				Promise.resolve(
					new Response(null, {
						status: 204,
						headers: {},
					})
				)
			);

			await apiClient.delete("/test/1");

			expect(fetch).toHaveBeenCalledWith(
				expect.anything(),
				expect.objectContaining({ method: "DELETE" })
			);
		});
	});

	describe("ApiClientError", () => {
		it("contains status, code, and details", () => {
			const details = { field: ["error message"] };
			const error = new ApiClientError("Test error", 400, "VALIDATION_ERROR", details);

			expect(error.message).toBe("Test error");
			expect(error.status).toBe(400);
			expect(error.code).toBe("VALIDATION_ERROR");
			expect(error.details).toEqual(details);
			expect(error.name).toBe("ApiClientError");
		});
	});
});

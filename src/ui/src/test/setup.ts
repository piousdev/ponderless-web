import { mock } from "bun:test";
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import type { ReactNode } from "react";

// Register happy-dom globals (window, document, etc.) BEFORE any other imports
GlobalRegistrator.register();

// Mock the auth module globally to avoid better-auth/react resolution issues in tests
mock.module("@/lib/auth", () => ({
	signOut: mock(() => Promise.resolve()),
	signIn: {
		email: mock(() => Promise.resolve({ data: null, error: null })),
		social: mock(() => Promise.resolve({ data: null, error: null })),
	},
	signUp: {
		email: mock(() => Promise.resolve({ data: null, error: null })),
	},
	useSession: mock(() => ({ data: null, isPending: false, error: null })),
	authClient: {
		forgetPassword: mock(() => Promise.resolve({ data: null, error: null })),
		resetPassword: mock(() => Promise.resolve({ data: null, error: null })),
	},
	// AuthProvider and useAuth for components using auth context
	AuthProvider: ({ children }: { children: ReactNode }) => children,
	useAuth: mock(() => ({
		user: null,
		isPending: false,
		error: null,
		refetch: () => {},
	})),
	resetPassword: mock(() => Promise.resolve({ data: null, error: null })),
}));

// Note: Each test file should call cleanup() from @testing-library/react in afterEach
// Or use: import { cleanup } from "@testing-library/react"; afterEach(cleanup);

// Mock import.meta.env for tests
Object.defineProperty(import.meta, "env", {
	value: {
		PUBLIC_API_URL: "/api",
		PUBLIC_APP_NAME: "Ponderless",
		PUBLIC_APP_URL: "http://localhost:3000",
	},
	writable: true,
});

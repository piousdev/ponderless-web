"use client";

import type { User } from "better-auth";
import { createContext, type ReactNode, useContext } from "react";
import { useSession as useBetterAuthSession } from "./client";

/**
 * Auth context value type
 */
interface AuthContextValue {
	/** Current authenticated user (null if not authenticated) */
	readonly user: User | null;
	/** Whether the session is being fetched */
	readonly isPending: boolean;
	/** Error if session fetch failed */
	readonly error: Error | null;
	/** Refetch the session (call after profile updates) */
	readonly refetch: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

interface AuthProviderProps {
	/** Initial user from server (Astro middleware) for hydration */
	readonly initialUser?: User | null;
	readonly children: ReactNode;
}

/**
 * Auth provider that wraps the application and provides reactive session state.
 *
 * Uses better-auth's useSession hook internally, which fetches and caches
 * session data. When refetch() is called (e.g., after profile update),
 * all components consuming the context will re-render with fresh data.
 *
 * @example
 * ```tsx
 * // In layout
 * <AuthProvider initialUser={user}>
 *   <App />
 * </AuthProvider>
 *
 * // In any component
 * const { user, refetch } = useAuth();
 * ```
 */
export function AuthProvider({ initialUser, children }: AuthProviderProps) {
	const { data: session, isPending, error, refetch } = useBetterAuthSession();

	// Use session user if available, otherwise fall back to initial user
	// This ensures hydration works correctly while session is being fetched
	const user = session?.user ?? initialUser ?? null;

	const value: AuthContextValue = {
		user,
		isPending,
		error: error ?? null,
		refetch,
	};

	return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/**
 * Hook to access auth context.
 *
 * Must be used within an AuthProvider.
 *
 * @example
 * ```tsx
 * function UserProfile() {
 *   const { user, refetch } = useAuth();
 *
 *   const handleProfileUpdate = async () => {
 *     await updateProfile(data);
 *     refetch(); // Refresh user data across the app
 *   };
 *
 *   return <div>{user?.name}</div>;
 * }
 * ```
 */
export function useAuth(): AuthContextValue {
	const context = useContext(AuthContext);
	if (!context) {
		throw new Error("useAuth must be used within an AuthProvider");
	}
	return context;
}

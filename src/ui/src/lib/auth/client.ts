import { createAuthClient } from "better-auth/react";

/**
 * Better Auth client for React islands.
 *
 * Use this for client-side auth mutations (sign in, sign out, etc.)
 * For server-side auth checks, use Astro middleware + Astro.locals.
 *
 * @example
 * ```tsx
 * // In a React component
 * import { useSession, signIn, signOut } from '@/lib/auth';
 *
 * function UserMenu() {
 *   const { data: session, isPending } = useSession();
 *
 *   if (isPending) return <Spinner />;
 *   if (!session) return <button onClick={() => signIn.email(...)}>Sign In</button>;
 *
 *   return (
 *     <div>
 *       <span>{session.user.name}</span>
 *       <button onClick={() => signOut()}>Sign Out</button>
 *     </div>
 *   );
 * }
 * ```
 */
/**
 * Get the base URL for auth client.
 * Uses PUBLIC_API_URL env var, or constructs from window.location in browser.
 */
function getBaseURL(): string {
	// Use env var if set (for SSR or explicit config)
	const envUrl = import.meta.env.PUBLIC_API_URL;
	if (envUrl && envUrl !== "/api") {
		return envUrl;
	}

	// In browser, use current origin
	if (typeof window !== "undefined") {
		return window.location.origin;
	}

	// Fallback for SSR - should be configured via env
	return "http://localhost:3000";
}

export const authClient = createAuthClient({
	baseURL: getBaseURL(),
});

/**
 * React hook for accessing session state.
 * Returns { data, isPending, error, refetch }
 */
export const useSession = authClient.useSession;

/**
 * Sign in methods
 */
export const signIn = authClient.signIn;

/**
 * Sign up methods
 */
export const signUp = authClient.signUp;

/**
 * Sign out the current user
 */
export const signOut = authClient.signOut;

/**
 * Password reset methods
 */
export const resetPassword = authClient.resetPassword;

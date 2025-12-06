/**
 * Auth Client Module
 *
 * Better Auth React client for client-side authentication.
 *
 * @example
 * ```tsx
 * import { useSession, signIn, signOut } from '@/lib/auth';
 *
 * function LoginButton() {
 *   const { data: session } = useSession();
 *
 *   if (session) {
 *     return <button onClick={() => signOut()}>Sign Out</button>;
 *   }
 *
 *   return <button onClick={() => signIn.social({ provider: 'google' })}>Sign In</button>;
 * }
 * ```
 */

export {
	authClient,
	resetPassword,
	signIn,
	signOut,
	signUp,
	useSession,
} from "./client";

export { AuthProvider, useAuth } from "./provider";

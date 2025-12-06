import { createAuthClient } from "better-auth/client";
import { adminClient, inferAdditionalFields } from "better-auth/client/plugins";

import type { auth } from "./index";

/**
 * Auth client for frontend usage.
 *
 * Import this in your frontend code to interact with Better Auth.
 * The baseURL should point to your API server.
 *
 * Includes admin client plugin for role-based access control.
 */
export const authClient = createAuthClient({
	baseURL: process.env.BETTER_AUTH_URL || "http://localhost:3000",
	plugins: [inferAdditionalFields<typeof auth>(), adminClient()],
});

export type Session = typeof authClient.$Infer.Session;
export type AuthClient = typeof authClient;

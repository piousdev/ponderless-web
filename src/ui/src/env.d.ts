/// <reference path="../.astro/types.d.ts" />

/**
 * Extend Astro's App.Locals interface with Better Auth session data.
 * This allows type-safe access to user/session in middleware and pages.
 * Note: Properties are not readonly because middleware needs to assign them.
 */
declare namespace App {
	interface Locals {
		user: import("better-auth").User | null;
		session: import("better-auth").Session | null;
	}
}

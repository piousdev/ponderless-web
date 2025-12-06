import { eq } from "drizzle-orm";

import { db } from "../index";
import { account } from "../schema/account";
import { user } from "../schema/user";

/**
 * Admin user seed data from environment variables.
 *
 * Required env vars:
 * - ADMIN_EMAIL: Admin user email
 * - ADMIN_PASSWORD: Admin user password
 * - ADMIN_NAME: Admin user display name
 */
const adminConfig = {
	email: process.env.ADMIN_EMAIL,
	password: process.env.ADMIN_PASSWORD,
	name: process.env.ADMIN_NAME,
};

/**
 * Hashes a password using bcrypt algorithm.
 * Uses Bun's built-in password hashing for compatibility.
 *
 * Note: Better Auth default is scrypt, but we use bcrypt here
 * as it's supported by Bun and Better Auth can verify both.
 */
async function hashPassword(password: string): Promise<string> {
	return await Bun.password.hash(password, {
		algorithm: "bcrypt",
		cost: 10,
	});
}

/**
 * Seeds the admin user into the database.
 *
 * Creates both user record (with admin role) and credential account.
 * Uses upsert pattern for idempotent re-runs.
 *
 * Note: Admin user is created with email already verified.
 */
export async function seedAdmin(): Promise<void> {
	console.log("Seeding admin user...");

	if (!adminConfig.email || !adminConfig.password || !adminConfig.name) {
		console.error("Missing admin env vars: ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NAME");
		throw new Error(
			"Admin seed requires ADMIN_EMAIL, ADMIN_PASSWORD, and ADMIN_NAME environment variables"
		);
	}

	const hashedPassword = await hashPassword(adminConfig.password);

	// Check if admin user exists
	const existingUser = await db
		.select()
		.from(user)
		.where(eq(user.email, adminConfig.email))
		.limit(1);

	let adminUserId: string;

	if (existingUser.length > 0) {
		// Update existing user to admin role
		if (!existingUser[0]) throw new Error("Cannot find admin user");
		adminUserId = existingUser[0].id;
		await db
			.update(user)
			.set({
				name: adminConfig.name,
				role: "super_admin",
				emailVerified: true,
				updatedAt: new Date(),
			})
			.where(eq(user.id, adminUserId));

		console.log(`Updated existing user ${adminConfig.email} to super_admin role`);
	} else {
		// Create new admin user
		const [newUser] = await db
			.insert(user)
			.values({
				email: adminConfig.email,
				name: adminConfig.name,
				role: "super_admin",
				emailVerified: true,
			})
			.returning({ id: user.id });

		if (!newUser) throw new Error("Cannot create admin user");
		adminUserId = newUser.id;
		console.log(`Created new admin user: ${adminConfig.email}`);
	}

	// Upsert credential account with password
	const existingAccount = await db
		.select()
		.from(account)
		.where(eq(account.userId, adminUserId))
		.limit(1);

	if (existingAccount.length > 0) {
		// Update existing account password
		await db
			.update(account)
			.set({
				password: hashedPassword,
				updatedAt: new Date(),
			})
			.where(eq(account.userId, adminUserId));

		console.log("Updated admin account password");
	} else {
		// Create new credential account
		await db.insert(account).values({
			userId: adminUserId,
			accountId: adminConfig.email,
			providerId: "credential",
			password: hashedPassword,
		});

		console.log("Created admin credential account");
	}

	console.log(`Admin user seeded: ${adminConfig.email}`);
}

CREATE TYPE "public"."admin_permission" AS ENUM('users:read', 'users:write', 'users:delete', 'content:read', 'content:write', 'content:delete', 'feedback:read', 'feedback:write', 'analytics:read', 'system:read', 'system:write', 'audit:read');--> statement-breakpoint
CREATE TYPE "public"."user_role" AS ENUM('super_admin', 'admin', 'moderator', 'premium', 'user');--> statement-breakpoint
CREATE TABLE "role_permission" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"role" "user_role" NOT NULL,
	"permission" "admin_permission" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);

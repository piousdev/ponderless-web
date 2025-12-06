CREATE TYPE "public"."webhook_processing_status" AS ENUM('pending', 'processed', 'failed', 'retrying');--> statement-breakpoint
CREATE TABLE "billing_audit_log" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid,
	"action" varchar(100) NOT NULL,
	"details" jsonb,
	"ip_address" varchar(45),
	"user_agent" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "streak_token_transaction" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"type" varchar(20) NOT NULL,
	"amount" integer NOT NULL,
	"reason" varchar(255) NOT NULL,
	"related_achievement_id" uuid,
	"balance_after" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "subscription_usage" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"subscription_id" uuid NOT NULL,
	"usage_date" date NOT NULL,
	"exercise_count" integer DEFAULT 0 NOT NULL,
	"repetition_count" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "subscription" ADD COLUMN "past_due_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "subscription" ADD COLUMN "grace_period_ends_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "payment_event" ADD COLUMN "processing_status" "webhook_processing_status" DEFAULT 'pending' NOT NULL;--> statement-breakpoint
ALTER TABLE "payment_event" ADD COLUMN "next_retry_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "billing_audit_log" ADD CONSTRAINT "billing_audit_log_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "streak_token_transaction" ADD CONSTRAINT "streak_token_transaction_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "streak_token_transaction" ADD CONSTRAINT "streak_token_transaction_related_achievement_id_achievement_id_fk" FOREIGN KEY ("related_achievement_id") REFERENCES "public"."achievement"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "subscription_usage" ADD CONSTRAINT "subscription_usage_subscription_id_subscription_id_fk" FOREIGN KEY ("subscription_id") REFERENCES "public"."subscription"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "billing_audit_log_user_id_idx" ON "billing_audit_log" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "billing_audit_log_action_idx" ON "billing_audit_log" USING btree ("action");--> statement-breakpoint
CREATE INDEX "billing_audit_log_created_at_idx" ON "billing_audit_log" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "streak_token_transaction_user_id_idx" ON "streak_token_transaction" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "streak_token_transaction_type_idx" ON "streak_token_transaction" USING btree ("type");--> statement-breakpoint
CREATE INDEX "streak_token_transaction_created_at_idx" ON "streak_token_transaction" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "subscription_usage_subscription_id_idx" ON "subscription_usage" USING btree ("subscription_id");--> statement-breakpoint
CREATE INDEX "subscription_usage_date_idx" ON "subscription_usage" USING btree ("usage_date");--> statement-breakpoint
CREATE INDEX "subscription_usage_subscription_date_idx" ON "subscription_usage" USING btree ("subscription_id","usage_date");--> statement-breakpoint
CREATE INDEX "subscription_grace_period_ends_at_idx" ON "subscription" USING btree ("grace_period_ends_at");--> statement-breakpoint
CREATE INDEX "payment_event_processing_status_idx" ON "payment_event" USING btree ("processing_status");--> statement-breakpoint
CREATE INDEX "payment_event_next_retry_at_idx" ON "payment_event" USING btree ("next_retry_at");
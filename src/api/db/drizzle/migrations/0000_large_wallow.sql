CREATE TYPE "public"."assignment_type" AS ENUM('daily_featured', 'practice', 'bonus', 'makeup', 'recommended', 'integration');--> statement-breakpoint
CREATE TYPE "public"."completion_status" AS ENUM('in_progress', 'completed', 'skipped', 'abandoned');--> statement-breakpoint
CREATE TYPE "public"."difficulty" AS ENUM('easy', 'medium', 'hard');--> statement-breakpoint
CREATE TYPE "public"."exercise_type" AS ENUM('multiple_choice', 'open_ended', 'scenario', 'ranking', 'matching', 'reflection', 'timed_decision');--> statement-breakpoint
CREATE TYPE "public"."intervention_status" AS ENUM('pending', 'active', 'resolved', 'dismissed');--> statement-breakpoint
CREATE TYPE "public"."intervention_type" AS ENUM('low_performance', 'plateau', 'rapid_decline', 'streak_risk', 'erratic_performance', 'long_absence');--> statement-breakpoint
CREATE TYPE "public"."subscription_status" AS ENUM('trialing', 'active', 'past_due', 'paused', 'canceled', 'expired');--> statement-breakpoint
CREATE TABLE "user" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" varchar(255) NOT NULL,
	"email_verified" boolean DEFAULT false NOT NULL,
	"name" varchar(255),
	"image" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "session" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"token" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"ip_address" varchar(45),
	"user_agent" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "session_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE "account" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"account_id" text NOT NULL,
	"provider_id" varchar(50) NOT NULL,
	"access_token" text,
	"refresh_token" text,
	"access_token_expires_at" timestamp with time zone,
	"refresh_token_expires_at" timestamp with time zone,
	"scope" text,
	"id_token" text,
	"password" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "verification" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"identifier" text NOT NULL,
	"value" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "user_profile" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"timezone" varchar(50) DEFAULT 'Europe/Brussels' NOT NULL,
	"locale" varchar(10) DEFAULT 'en' NOT NULL,
	"country" varchar(2),
	"onboarding_completed_at" timestamp with time zone,
	"onboarding_step" smallint DEFAULT 0 NOT NULL,
	"onboarding_data" jsonb,
	"daily_reminder_enabled" boolean DEFAULT true NOT NULL,
	"daily_reminder_time" time DEFAULT '09:00' NOT NULL,
	"weekend_reminders_enabled" boolean DEFAULT true NOT NULL,
	"email_notifications_enabled" boolean DEFAULT true NOT NULL,
	"push_notifications_enabled" boolean DEFAULT true NOT NULL,
	"preferred_difficulty" varchar(20) DEFAULT 'adaptive' NOT NULL,
	"daily_goal_minutes" smallint DEFAULT 2 NOT NULL,
	"focus_modules" jsonb DEFAULT '[]'::jsonb,
	"referral_source" varchar(100),
	"referral_code" varchar(50),
	"utm_source" varchar(100),
	"utm_medium" varchar(100),
	"utm_campaign" varchar(100),
	"utm_content" varchar(100),
	"utm_term" varchar(100),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_profile_user_id_unique" UNIQUE("user_id")
);
--> statement-breakpoint
CREATE TABLE "plan" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(100) NOT NULL,
	"slug" varchar(50) NOT NULL,
	"description" text,
	"price_cents" integer NOT NULL,
	"currency" varchar(3) DEFAULT 'EUR' NOT NULL,
	"interval" varchar(20) NOT NULL,
	"interval_count" smallint DEFAULT 1 NOT NULL,
	"trial_days" smallint DEFAULT 0 NOT NULL,
	"features" jsonb NOT NULL,
	"creem_product_id" varchar(100),
	"creem_price_id" varchar(100),
	"active" boolean DEFAULT true NOT NULL,
	"display_order" smallint DEFAULT 0 NOT NULL,
	"highlighted" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "plan_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "subscription" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"plan_id" uuid NOT NULL,
	"status" "subscription_status" NOT NULL,
	"creem_subscription_id" varchar(100),
	"creem_customer_id" varchar(100),
	"current_period_start" timestamp with time zone NOT NULL,
	"current_period_end" timestamp with time zone NOT NULL,
	"trial_start" timestamp with time zone,
	"trial_end" timestamp with time zone,
	"cancel_at_period_end" boolean DEFAULT false NOT NULL,
	"canceled_at" timestamp with time zone,
	"cancellation_reason" text,
	"cancellation_feedback" text,
	"paused_at" timestamp with time zone,
	"resumes_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "subscription_creem_subscription_id_unique" UNIQUE("creem_subscription_id")
);
--> statement-breakpoint
CREATE TABLE "payment_event" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid,
	"subscription_id" uuid,
	"creem_event_id" varchar(100) NOT NULL,
	"event_type" varchar(100) NOT NULL,
	"payload" jsonb NOT NULL,
	"processed_at" timestamp with time zone,
	"processing_error" text,
	"retry_count" smallint DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "payment_event_creem_event_id_unique" UNIQUE("creem_event_id")
);
--> statement-breakpoint
CREATE TABLE "invoice" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"subscription_id" uuid,
	"creem_invoice_id" varchar(100),
	"invoice_number" varchar(50),
	"status" varchar(30) NOT NULL,
	"subtotal_cents" integer NOT NULL,
	"tax_cents" integer DEFAULT 0 NOT NULL,
	"total_cents" integer NOT NULL,
	"currency" varchar(3) DEFAULT 'EUR' NOT NULL,
	"vat_rate" numeric(5, 2),
	"vat_number" varchar(50),
	"vat_country" varchar(2),
	"invoice_date" date NOT NULL,
	"due_date" date,
	"paid_at" timestamp with time zone,
	"invoice_url" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "invoice_creem_invoice_id_unique" UNIQUE("creem_invoice_id")
);
--> statement-breakpoint
CREATE TABLE "module" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(100) NOT NULL,
	"slug" varchar(50) NOT NULL,
	"description" text NOT NULL,
	"short_description" varchar(255),
	"icon" varchar(50),
	"color" varchar(7),
	"pipeline_phase" varchar(30) NOT NULL,
	"learning_objectives" jsonb DEFAULT '[]'::jsonb,
	"related_modules" jsonb DEFAULT '[]'::jsonb,
	"estimated_duration_minutes" smallint DEFAULT 2 NOT NULL,
	"total_exercises" integer DEFAULT 0 NOT NULL,
	"display_order" smallint DEFAULT 0 NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"requires_subscription" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "module_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "exercise" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"module_id" uuid NOT NULL,
	"title" varchar(255) NOT NULL,
	"slug" varchar(100) NOT NULL,
	"description" text,
	"instructions" text NOT NULL,
	"instructions_short" varchar(500),
	"exercise_type" "exercise_type" NOT NULL,
	"content" jsonb NOT NULL,
	"level" smallint DEFAULT 1 NOT NULL,
	"difficulty_score" smallint DEFAULT 50 NOT NULL,
	"difficulty" "difficulty" DEFAULT 'medium' NOT NULL,
	"estimated_duration_seconds" smallint DEFAULT 120 NOT NULL,
	"points" smallint DEFAULT 10 NOT NULL,
	"scoring_type" varchar(30) DEFAULT 'binary' NOT NULL,
	"scoring_rubric" jsonb,
	"ai_evaluation_enabled" boolean DEFAULT false NOT NULL,
	"ai_evaluation_prompt" text,
	"tags" jsonb DEFAULT '[]'::jsonb,
	"bias_types" jsonb DEFAULT '[]'::jsonb,
	"has_extended_mode" boolean DEFAULT false NOT NULL,
	"extended_content" jsonb,
	"is_integration_exercise" boolean DEFAULT false NOT NULL,
	"required_modules" jsonb DEFAULT '[]'::jsonb,
	"active" boolean DEFAULT true NOT NULL,
	"published_at" timestamp with time zone,
	"completion_count" integer DEFAULT 0 NOT NULL,
	"average_score" numeric(5, 2),
	"average_duration_seconds" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "exercise_attempt" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"exercise_id" uuid NOT NULL,
	"module_id" uuid NOT NULL,
	"daily_assignment_id" uuid,
	"session_id" uuid,
	"attempt_number" smallint DEFAULT 1 NOT NULL,
	"exercise_level" smallint NOT NULL,
	"exercise_difficulty_score" smallint NOT NULL,
	"started_at" timestamp with time zone NOT NULL,
	"completed_at" timestamp with time zone,
	"duration_seconds" integer,
	"response" jsonb,
	"score" smallint,
	"points_earned" smallint,
	"max_points" smallint,
	"ai_feedback" jsonb,
	"status" "completion_status" DEFAULT 'in_progress' NOT NULL,
	"device_type" varchar(20),
	"platform" varchar(20),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "daily_assignment" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"exercise_id" uuid NOT NULL,
	"module_id" uuid NOT NULL,
	"assigned_date" date NOT NULL,
	"assignment_type" "assignment_type" DEFAULT 'daily_featured' NOT NULL,
	"status" varchar(20) DEFAULT 'pending' NOT NULL,
	"completed_at" timestamp with time zone,
	"best_score" smallint,
	"total_attempts" smallint DEFAULT 0 NOT NULL,
	"expires_at" timestamp with time zone,
	"original_date" date,
	"reminder_sent_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "module_progress" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"module_id" uuid NOT NULL,
	"current_level" smallint DEFAULT 1 NOT NULL,
	"level_progress" smallint DEFAULT 0 NOT NULL,
	"exercises_completed" integer DEFAULT 0 NOT NULL,
	"exercises_available" integer DEFAULT 0 NOT NULL,
	"total_score" integer DEFAULT 0 NOT NULL,
	"max_possible_score" integer DEFAULT 0 NOT NULL,
	"average_score_percentage" numeric(5, 2),
	"total_duration_seconds" integer DEFAULT 0 NOT NULL,
	"status" varchar(20) DEFAULT 'not_started' NOT NULL,
	"started_at" timestamp with time zone,
	"last_activity_at" timestamp with time zone,
	"milestones_reached" jsonb DEFAULT '{}'::jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "performance_summary" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"module_id" uuid NOT NULL,
	"summary_date" date NOT NULL,
	"time_window" varchar(20) NOT NULL,
	"total_exercises" integer DEFAULT 0 NOT NULL,
	"avg_score" numeric(5, 2),
	"median_score" numeric(5, 2),
	"score_std_deviation" numeric(5, 2),
	"avg_time_seconds" integer,
	"score_trend" varchar(20),
	"trend_slope" numeric(6, 4),
	"trend_confidence" numeric(4, 3),
	"strong_question_types" jsonb DEFAULT '[]'::jsonb,
	"weak_question_types" jsonb DEFAULT '[]'::jsonb,
	"strong_bias_types" jsonb DEFAULT '[]'::jsonb,
	"weak_bias_types" jsonb DEFAULT '[]'::jsonb,
	"computed_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "adaptive_profile" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"module_id" uuid NOT NULL,
	"weighted_score" numeric(5, 2),
	"performance_velocity" numeric(6, 4),
	"consistency_score" numeric(5, 2),
	"detected_difficulty_preference" smallint,
	"recommended_difficulty" smallint,
	"needs_support" boolean DEFAULT false NOT NULL,
	"is_excelling" boolean DEFAULT false NOT NULL,
	"is_plateaued" boolean DEFAULT false NOT NULL,
	"cross_module_boost" smallint DEFAULT 0 NOT NULL,
	"last_adaptation_triggers" jsonb DEFAULT '[]'::jsonb,
	"has_minimum_data" boolean DEFAULT false NOT NULL,
	"exercise_count" integer DEFAULT 0 NOT NULL,
	"last_computed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "intervention" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"module_id" uuid,
	"intervention_type" "intervention_type" NOT NULL,
	"severity" varchar(20) NOT NULL,
	"trigger_data" jsonb NOT NULL,
	"actions_taken" jsonb DEFAULT '[]'::jsonb,
	"status" "intervention_status" DEFAULT 'pending' NOT NULL,
	"resolved_at" timestamp with time zone,
	"resolution_type" varchar(50),
	"post_intervention_score" numeric(5, 2),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "adaptation_log" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"module_id" uuid,
	"adaptation_type" varchar(50) NOT NULL,
	"previous_value" jsonb,
	"new_value" jsonb,
	"reason" text,
	"trigger_source" varchar(50) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "streak" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"current_streak" integer DEFAULT 0 NOT NULL,
	"streak_start_date" date,
	"last_completed_date" date,
	"longest_streak" integer DEFAULT 0 NOT NULL,
	"longest_streak_start_date" date,
	"longest_streak_end_date" date,
	"freeze_tokens_available" smallint DEFAULT 0 NOT NULL,
	"freeze_tokens_earned_total" integer DEFAULT 0 NOT NULL,
	"freeze_tokens_used_total" integer DEFAULT 0 NOT NULL,
	"last_freeze_used_at" timestamp with time zone,
	"grace_days_remaining" smallint DEFAULT 1 NOT NULL,
	"grace_day_used_at" timestamp with time zone,
	"total_days_completed" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "streak_user_id_unique" UNIQUE("user_id")
);
--> statement-breakpoint
CREATE TABLE "streak_history" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"streak_length" integer NOT NULL,
	"start_date" date NOT NULL,
	"end_date" date NOT NULL,
	"end_reason" varchar(30) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "daily_activity" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"activity_date" date NOT NULL,
	"unique_exercises_completed" smallint DEFAULT 0 NOT NULL,
	"repetitions_used" smallint DEFAULT 0 NOT NULL,
	"completed_exercise_ids" jsonb DEFAULT '[]'::jsonb,
	"daily_featured_completed" boolean DEFAULT false NOT NULL,
	"daily_featured_completed_at" timestamp with time zone,
	"streak_token_earned" boolean DEFAULT false NOT NULL,
	"total_time_seconds" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "achievement" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(100) NOT NULL,
	"slug" varchar(50) NOT NULL,
	"description" text NOT NULL,
	"icon" varchar(50),
	"badge_image_url" text,
	"category" varchar(50) NOT NULL,
	"criteria_type" varchar(50) NOT NULL,
	"criteria_value" integer NOT NULL,
	"criteria_metadata" jsonb,
	"module_id" uuid,
	"is_milestone_badge" boolean DEFAULT false NOT NULL,
	"milestone_level" smallint,
	"points" integer DEFAULT 0 NOT NULL,
	"freeze_token_reward" smallint DEFAULT 0 NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"secret" boolean DEFAULT false NOT NULL,
	"display_order" smallint DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "achievement_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "user_achievement" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"achievement_id" uuid NOT NULL,
	"progress" integer DEFAULT 0 NOT NULL,
	"progress_target" integer NOT NULL,
	"earned_at" timestamp with time zone,
	"notified_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "assessment_type" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(100) NOT NULL,
	"slug" varchar(50) NOT NULL,
	"description" text,
	"duration_minutes" smallint NOT NULL,
	"question_count" smallint NOT NULL,
	"scoring_method" varchar(50) NOT NULL,
	"max_score" integer NOT NULL,
	"subscales" jsonb DEFAULT '[]'::jsonb,
	"frequency_days" smallint DEFAULT 30 NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "assessment_type_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "assessment_attempt" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"assessment_type_id" uuid NOT NULL,
	"started_at" timestamp with time zone NOT NULL,
	"completed_at" timestamp with time zone,
	"duration_seconds" integer,
	"status" varchar(20) DEFAULT 'in_progress' NOT NULL,
	"raw_score" integer,
	"percentile_rank" smallint,
	"subscale_scores" jsonb DEFAULT '[]'::jsonb,
	"responses" jsonb DEFAULT '[]'::jsonb,
	"adaptations_triggered" jsonb DEFAULT '[]'::jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "notification" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"type" varchar(50) NOT NULL,
	"title" varchar(255) NOT NULL,
	"body" text NOT NULL,
	"action_url" text,
	"action_label" varchar(50),
	"data" jsonb,
	"read_at" timestamp with time zone,
	"dismissed_at" timestamp with time zone,
	"channels" jsonb DEFAULT '{"inApp":true,"push":false,"email":false}'::jsonb NOT NULL,
	"scheduled_for" timestamp with time zone,
	"sent_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "push_subscription" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"endpoint" text NOT NULL,
	"keys" jsonb NOT NULL,
	"user_agent" text,
	"device_type" varchar(30),
	"device_name" varchar(100),
	"active" boolean DEFAULT true NOT NULL,
	"last_used_at" timestamp with time zone,
	"failure_count" smallint DEFAULT 0 NOT NULL,
	"last_failure_reason" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "exercise_feedback" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"exercise_id" uuid NOT NULL,
	"attempt_id" uuid,
	"rating" smallint NOT NULL,
	"feedback_type" varchar(30),
	"comment" text,
	"reviewed_at" timestamp with time zone,
	"reviewed_by" uuid,
	"review_notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "app_feedback" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid,
	"type" varchar(30) NOT NULL,
	"subject" varchar(255),
	"message" text NOT NULL,
	"page" varchar(255),
	"user_agent" text,
	"screen_size" varchar(20),
	"email" varchar(255),
	"status" varchar(20) DEFAULT 'new' NOT NULL,
	"resolved_at" timestamp with time zone,
	"resolved_by" uuid,
	"resolution_notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "user_consent" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"consent_type" varchar(50) NOT NULL,
	"consent_version" varchar(20) NOT NULL,
	"granted" boolean NOT NULL,
	"granted_at" timestamp with time zone,
	"revoked_at" timestamp with time zone,
	"ip_address" varchar(45),
	"user_agent" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "data_deletion_request" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"requested_at" timestamp with time zone DEFAULT now() NOT NULL,
	"reason" text,
	"status" varchar(30) DEFAULT 'pending' NOT NULL,
	"processed_at" timestamp with time zone,
	"completed_at" timestamp with time zone,
	"deleted_data" jsonb,
	"error_details" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "data_export_request" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"requested_at" timestamp with time zone DEFAULT now() NOT NULL,
	"format" varchar(20) DEFAULT 'json' NOT NULL,
	"status" varchar(30) DEFAULT 'pending' NOT NULL,
	"processed_at" timestamp with time zone,
	"download_url" text,
	"expires_at" timestamp with time zone,
	"file_size_bytes" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "setting" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"key" varchar(100) NOT NULL,
	"value" jsonb NOT NULL,
	"value_type" varchar(20) NOT NULL,
	"description" text,
	"category" varchar(50) DEFAULT 'general' NOT NULL,
	"is_public" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "setting_key_unique" UNIQUE("key")
);
--> statement-breakpoint
CREATE TABLE "feature_flag" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"key" varchar(100) NOT NULL,
	"name" varchar(100) NOT NULL,
	"description" text,
	"enabled" boolean DEFAULT false NOT NULL,
	"targeting_rules" jsonb,
	"start_at" timestamp with time zone,
	"end_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "feature_flag_key_unique" UNIQUE("key")
);
--> statement-breakpoint
CREATE TABLE "audit_log" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid,
	"actor_type" varchar(30) NOT NULL,
	"action" varchar(100) NOT NULL,
	"resource_type" varchar(50) NOT NULL,
	"resource_id" uuid,
	"changes" jsonb,
	"metadata" jsonb,
	"ip_address" varchar(45),
	"user_agent" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "batch_job" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"job_type" varchar(50) NOT NULL,
	"started_at" timestamp with time zone NOT NULL,
	"completed_at" timestamp with time zone,
	"status" varchar(20) DEFAULT 'running' NOT NULL,
	"records_processed" integer DEFAULT 0 NOT NULL,
	"records_failed" integer DEFAULT 0 NOT NULL,
	"error_details" jsonb DEFAULT '[]'::jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "session" ADD CONSTRAINT "session_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "account" ADD CONSTRAINT "account_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_profile" ADD CONSTRAINT "user_profile_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "subscription" ADD CONSTRAINT "subscription_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "subscription" ADD CONSTRAINT "subscription_plan_id_plan_id_fk" FOREIGN KEY ("plan_id") REFERENCES "public"."plan"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payment_event" ADD CONSTRAINT "payment_event_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payment_event" ADD CONSTRAINT "payment_event_subscription_id_subscription_id_fk" FOREIGN KEY ("subscription_id") REFERENCES "public"."subscription"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invoice" ADD CONSTRAINT "invoice_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invoice" ADD CONSTRAINT "invoice_subscription_id_subscription_id_fk" FOREIGN KEY ("subscription_id") REFERENCES "public"."subscription"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exercise" ADD CONSTRAINT "exercise_module_id_module_id_fk" FOREIGN KEY ("module_id") REFERENCES "public"."module"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exercise_attempt" ADD CONSTRAINT "exercise_attempt_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exercise_attempt" ADD CONSTRAINT "exercise_attempt_exercise_id_exercise_id_fk" FOREIGN KEY ("exercise_id") REFERENCES "public"."exercise"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exercise_attempt" ADD CONSTRAINT "exercise_attempt_module_id_module_id_fk" FOREIGN KEY ("module_id") REFERENCES "public"."module"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exercise_attempt" ADD CONSTRAINT "exercise_attempt_daily_assignment_id_daily_assignment_id_fk" FOREIGN KEY ("daily_assignment_id") REFERENCES "public"."daily_assignment"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "daily_assignment" ADD CONSTRAINT "daily_assignment_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "daily_assignment" ADD CONSTRAINT "daily_assignment_exercise_id_exercise_id_fk" FOREIGN KEY ("exercise_id") REFERENCES "public"."exercise"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "daily_assignment" ADD CONSTRAINT "daily_assignment_module_id_module_id_fk" FOREIGN KEY ("module_id") REFERENCES "public"."module"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "module_progress" ADD CONSTRAINT "module_progress_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "module_progress" ADD CONSTRAINT "module_progress_module_id_module_id_fk" FOREIGN KEY ("module_id") REFERENCES "public"."module"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "performance_summary" ADD CONSTRAINT "performance_summary_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "performance_summary" ADD CONSTRAINT "performance_summary_module_id_module_id_fk" FOREIGN KEY ("module_id") REFERENCES "public"."module"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "adaptive_profile" ADD CONSTRAINT "adaptive_profile_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "adaptive_profile" ADD CONSTRAINT "adaptive_profile_module_id_module_id_fk" FOREIGN KEY ("module_id") REFERENCES "public"."module"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "intervention" ADD CONSTRAINT "intervention_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "intervention" ADD CONSTRAINT "intervention_module_id_module_id_fk" FOREIGN KEY ("module_id") REFERENCES "public"."module"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "adaptation_log" ADD CONSTRAINT "adaptation_log_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "adaptation_log" ADD CONSTRAINT "adaptation_log_module_id_module_id_fk" FOREIGN KEY ("module_id") REFERENCES "public"."module"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "streak" ADD CONSTRAINT "streak_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "streak_history" ADD CONSTRAINT "streak_history_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "daily_activity" ADD CONSTRAINT "daily_activity_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "achievement" ADD CONSTRAINT "achievement_module_id_module_id_fk" FOREIGN KEY ("module_id") REFERENCES "public"."module"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_achievement" ADD CONSTRAINT "user_achievement_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_achievement" ADD CONSTRAINT "user_achievement_achievement_id_achievement_id_fk" FOREIGN KEY ("achievement_id") REFERENCES "public"."achievement"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "assessment_attempt" ADD CONSTRAINT "assessment_attempt_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "assessment_attempt" ADD CONSTRAINT "assessment_attempt_assessment_type_id_assessment_type_id_fk" FOREIGN KEY ("assessment_type_id") REFERENCES "public"."assessment_type"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notification" ADD CONSTRAINT "notification_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "push_subscription" ADD CONSTRAINT "push_subscription_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exercise_feedback" ADD CONSTRAINT "exercise_feedback_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exercise_feedback" ADD CONSTRAINT "exercise_feedback_exercise_id_exercise_id_fk" FOREIGN KEY ("exercise_id") REFERENCES "public"."exercise"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exercise_feedback" ADD CONSTRAINT "exercise_feedback_attempt_id_exercise_attempt_id_fk" FOREIGN KEY ("attempt_id") REFERENCES "public"."exercise_attempt"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app_feedback" ADD CONSTRAINT "app_feedback_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_consent" ADD CONSTRAINT "user_consent_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "data_deletion_request" ADD CONSTRAINT "data_deletion_request_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "data_export_request" ADD CONSTRAINT "data_export_request_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "audit_log" ADD CONSTRAINT "audit_log_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "user_email_idx" ON "user" USING btree ("email");--> statement-breakpoint
CREATE INDEX "user_created_at_idx" ON "user" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "session_user_id_idx" ON "session" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "session_token_idx" ON "session" USING btree ("token");--> statement-breakpoint
CREATE INDEX "session_expires_at_idx" ON "session" USING btree ("expires_at");--> statement-breakpoint
CREATE INDEX "account_user_id_idx" ON "account" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "account_provider_account_idx" ON "account" USING btree ("provider_id","account_id");--> statement-breakpoint
CREATE INDEX "verification_identifier_idx" ON "verification" USING btree ("identifier");--> statement-breakpoint
CREATE INDEX "user_profile_user_id_idx" ON "user_profile" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "plan_slug_idx" ON "plan" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "plan_active_idx" ON "plan" USING btree ("active");--> statement-breakpoint
CREATE INDEX "subscription_user_id_idx" ON "subscription" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "subscription_status_idx" ON "subscription" USING btree ("status");--> statement-breakpoint
CREATE INDEX "subscription_creem_subscription_id_idx" ON "subscription" USING btree ("creem_subscription_id");--> statement-breakpoint
CREATE INDEX "subscription_current_period_end_idx" ON "subscription" USING btree ("current_period_end");--> statement-breakpoint
CREATE INDEX "payment_event_user_id_idx" ON "payment_event" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "payment_event_event_type_idx" ON "payment_event" USING btree ("event_type");--> statement-breakpoint
CREATE INDEX "payment_event_creem_event_id_idx" ON "payment_event" USING btree ("creem_event_id");--> statement-breakpoint
CREATE INDEX "payment_event_created_at_idx" ON "payment_event" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "invoice_user_id_idx" ON "invoice" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "invoice_status_idx" ON "invoice" USING btree ("status");--> statement-breakpoint
CREATE INDEX "invoice_invoice_date_idx" ON "invoice" USING btree ("invoice_date");--> statement-breakpoint
CREATE INDEX "module_slug_idx" ON "module" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "module_active_idx" ON "module" USING btree ("active");--> statement-breakpoint
CREATE INDEX "module_pipeline_phase_idx" ON "module" USING btree ("pipeline_phase");--> statement-breakpoint
CREATE INDEX "exercise_module_id_idx" ON "exercise" USING btree ("module_id");--> statement-breakpoint
CREATE INDEX "exercise_level_idx" ON "exercise" USING btree ("level");--> statement-breakpoint
CREATE INDEX "exercise_difficulty_score_idx" ON "exercise" USING btree ("difficulty_score");--> statement-breakpoint
CREATE INDEX "exercise_active_idx" ON "exercise" USING btree ("active");--> statement-breakpoint
CREATE INDEX "exercise_exercise_type_idx" ON "exercise" USING btree ("exercise_type");--> statement-breakpoint
CREATE INDEX "exercise_is_integration_idx" ON "exercise" USING btree ("is_integration_exercise");--> statement-breakpoint
CREATE UNIQUE INDEX "exercise_module_slug_idx" ON "exercise" USING btree ("module_id","slug");--> statement-breakpoint
CREATE INDEX "exercise_attempts_user_id_idx" ON "exercise_attempt" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "exercise_attempts_exercise_id_idx" ON "exercise_attempt" USING btree ("exercise_id");--> statement-breakpoint
CREATE INDEX "exercise_attempts_module_id_idx" ON "exercise_attempt" USING btree ("module_id");--> statement-breakpoint
CREATE INDEX "exercise_attempts_user_exercise_idx" ON "exercise_attempt" USING btree ("user_id","exercise_id");--> statement-breakpoint
CREATE INDEX "exercise_attempts_completed_at_idx" ON "exercise_attempt" USING btree ("completed_at");--> statement-breakpoint
CREATE INDEX "exercise_attempts_status_idx" ON "exercise_attempt" USING btree ("status");--> statement-breakpoint
CREATE INDEX "exercise_attempts_created_at_idx" ON "exercise_attempt" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "daily_assignment_user_id_idx" ON "daily_assignment" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "daily_assignment_assigned_date_idx" ON "daily_assignment" USING btree ("assigned_date");--> statement-breakpoint
CREATE INDEX "daily_assignment_user_date_idx" ON "daily_assignment" USING btree ("user_id","assigned_date");--> statement-breakpoint
CREATE INDEX "daily_assignment_status_idx" ON "daily_assignment" USING btree ("status");--> statement-breakpoint
CREATE UNIQUE INDEX "daily_assignment_user_date_type_idx" ON "daily_assignment" USING btree ("user_id","assigned_date","assignment_type");--> statement-breakpoint
CREATE INDEX "module_progress_user_id_idx" ON "module_progress" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "module_progress_module_id_idx" ON "module_progress" USING btree ("module_id");--> statement-breakpoint
CREATE UNIQUE INDEX "module_progress_user_module_idx" ON "module_progress" USING btree ("user_id","module_id");--> statement-breakpoint
CREATE INDEX "performance_summary_user_id_idx" ON "performance_summary" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "performance_summary_module_id_idx" ON "performance_summary" USING btree ("module_id");--> statement-breakpoint
CREATE INDEX "performance_summary_summary_date_idx" ON "performance_summary" USING btree ("summary_date");--> statement-breakpoint
CREATE UNIQUE INDEX "performance_summary_unique_idx" ON "performance_summary" USING btree ("user_id","module_id","summary_date","time_window");--> statement-breakpoint
CREATE INDEX "adaptive_profile_user_id_idx" ON "adaptive_profile" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "adaptive_profile_module_id_idx" ON "adaptive_profile" USING btree ("module_id");--> statement-breakpoint
CREATE INDEX "adaptive_profile_needs_support_idx" ON "adaptive_profile" USING btree ("needs_support");--> statement-breakpoint
CREATE UNIQUE INDEX "adaptive_profile_user_module_idx" ON "adaptive_profile" USING btree ("user_id","module_id");--> statement-breakpoint
CREATE INDEX "intervention_user_id_idx" ON "intervention" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "intervention_type_idx" ON "intervention" USING btree ("intervention_type");--> statement-breakpoint
CREATE INDEX "intervention_status_idx" ON "intervention" USING btree ("status");--> statement-breakpoint
CREATE INDEX "intervention_created_at_idx" ON "intervention" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "adaptation_log_user_id_idx" ON "adaptation_log" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "adaptation_log_created_at_idx" ON "adaptation_log" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "streak_user_id_idx" ON "streak" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "streak_current_streak_idx" ON "streak" USING btree ("current_streak");--> statement-breakpoint
CREATE INDEX "streak_history_user_id_idx" ON "streak_history" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "streak_history_streak_length_idx" ON "streak_history" USING btree ("streak_length");--> statement-breakpoint
CREATE INDEX "daily_activity_user_id_idx" ON "daily_activity" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "daily_activity_date_idx" ON "daily_activity" USING btree ("activity_date");--> statement-breakpoint
CREATE UNIQUE INDEX "daily_activity_user_date_idx" ON "daily_activity" USING btree ("user_id","activity_date");--> statement-breakpoint
CREATE INDEX "achievement_slug_idx" ON "achievement" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "achievement_category_idx" ON "achievement" USING btree ("category");--> statement-breakpoint
CREATE INDEX "achievement_module_id_idx" ON "achievement" USING btree ("module_id");--> statement-breakpoint
CREATE INDEX "user_achievement_user_id_idx" ON "user_achievement" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "user_achievement_achievement_id_idx" ON "user_achievement" USING btree ("achievement_id");--> statement-breakpoint
CREATE INDEX "user_achievement_earned_at_idx" ON "user_achievement" USING btree ("earned_at");--> statement-breakpoint
CREATE UNIQUE INDEX "user_achievement_user_achievement_idx" ON "user_achievement" USING btree ("user_id","achievement_id");--> statement-breakpoint
CREATE INDEX "assessment_type_slug_idx" ON "assessment_type" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "assessment_attempt_user_id_idx" ON "assessment_attempt" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "assessment_attempt_type_id_idx" ON "assessment_attempt" USING btree ("assessment_type_id");--> statement-breakpoint
CREATE INDEX "assessment_attempt_completed_at_idx" ON "assessment_attempt" USING btree ("completed_at");--> statement-breakpoint
CREATE INDEX "notification_user_id_idx" ON "notification" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "notification_type_idx" ON "notification" USING btree ("type");--> statement-breakpoint
CREATE INDEX "notification_read_at_idx" ON "notification" USING btree ("read_at");--> statement-breakpoint
CREATE INDEX "notification_created_at_idx" ON "notification" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "push_subscription_user_id_idx" ON "push_subscription" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "push_subscription_active_idx" ON "push_subscription" USING btree ("active");--> statement-breakpoint
CREATE UNIQUE INDEX "push_subscription_endpoint_idx" ON "push_subscription" USING btree ("endpoint");--> statement-breakpoint
CREATE INDEX "exercise_feedback_user_id_idx" ON "exercise_feedback" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "exercise_feedback_exercise_id_idx" ON "exercise_feedback" USING btree ("exercise_id");--> statement-breakpoint
CREATE INDEX "exercise_feedback_rating_idx" ON "exercise_feedback" USING btree ("rating");--> statement-breakpoint
CREATE INDEX "app_feedback_user_id_idx" ON "app_feedback" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "app_feedback_type_idx" ON "app_feedback" USING btree ("type");--> statement-breakpoint
CREATE INDEX "app_feedback_status_idx" ON "app_feedback" USING btree ("status");--> statement-breakpoint
CREATE INDEX "user_consent_user_id_idx" ON "user_consent" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "user_consent_type_idx" ON "user_consent" USING btree ("consent_type");--> statement-breakpoint
CREATE INDEX "data_deletion_request_user_id_idx" ON "data_deletion_request" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "data_deletion_request_status_idx" ON "data_deletion_request" USING btree ("status");--> statement-breakpoint
CREATE INDEX "data_export_request_user_id_idx" ON "data_export_request" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "data_export_request_status_idx" ON "data_export_request" USING btree ("status");--> statement-breakpoint
CREATE INDEX "setting_key_idx" ON "setting" USING btree ("key");--> statement-breakpoint
CREATE INDEX "setting_category_idx" ON "setting" USING btree ("category");--> statement-breakpoint
CREATE INDEX "feature_flag_key_idx" ON "feature_flag" USING btree ("key");--> statement-breakpoint
CREATE INDEX "feature_flag_enabled_idx" ON "feature_flag" USING btree ("enabled");--> statement-breakpoint
CREATE INDEX "audit_log_user_id_idx" ON "audit_log" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "audit_log_action_idx" ON "audit_log" USING btree ("action");--> statement-breakpoint
CREATE INDEX "audit_log_resource_idx" ON "audit_log" USING btree ("resource_type","resource_id");--> statement-breakpoint
CREATE INDEX "audit_log_created_at_idx" ON "audit_log" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "batch_job_job_type_idx" ON "batch_job" USING btree ("job_type");--> statement-breakpoint
CREATE INDEX "batch_job_status_idx" ON "batch_job" USING btree ("status");--> statement-breakpoint
CREATE INDEX "batch_job_started_at_idx" ON "batch_job" USING btree ("started_at");
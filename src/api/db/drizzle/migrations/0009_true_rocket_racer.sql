-- Convert exercise_type column to text so we can modify values
ALTER TABLE "exercise" ALTER COLUMN "exercise_type" SET DATA TYPE text;--> statement-breakpoint

-- Migrate existing five_whys records to causal_analysis
UPDATE "exercise" SET "exercise_type" = 'causal_analysis' WHERE "exercise_type" = 'five_whys';--> statement-breakpoint

-- Drop the old enum type
DROP TYPE "public"."exercise_type";--> statement-breakpoint

-- Create new enum type without five_whys, with causal_analysis instead
CREATE TYPE "public"."exercise_type" AS ENUM('multiple_choice', 'open_ended', 'scenario', 'ranking', 'matching', 'reflection', 'timed_decision', 'guided_analysis', 'causal_analysis');--> statement-breakpoint

-- Convert column back to enum
ALTER TABLE "exercise" ALTER COLUMN "exercise_type" SET DATA TYPE "public"."exercise_type" USING "exercise_type"::"public"."exercise_type";
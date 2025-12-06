ALTER TYPE "public"."exercise_type" ADD VALUE 'guided_analysis';--> statement-breakpoint
ALTER TYPE "public"."exercise_type" ADD VALUE 'five_whys';--> statement-breakpoint
CREATE TABLE "session_step_response" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"attempt_id" uuid NOT NULL,
	"step_number" smallint NOT NULL,
	"step_title" text,
	"prompt" text NOT NULL,
	"ai_generated_prompt" text,
	"response" jsonb NOT NULL,
	"started_at" timestamp with time zone NOT NULL,
	"completed_at" timestamp with time zone,
	"duration_seconds" integer,
	"ai_feedback" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "exercise_attempt" ADD COLUMN "current_step_index" smallint DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "exercise_attempt" ADD COLUMN "total_steps" smallint;--> statement-breakpoint
ALTER TABLE "session_step_response" ADD CONSTRAINT "session_step_response_attempt_id_exercise_attempt_id_fk" FOREIGN KEY ("attempt_id") REFERENCES "public"."exercise_attempt"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "session_step_response_attempt_id_idx" ON "session_step_response" USING btree ("attempt_id");--> statement-breakpoint
CREATE INDEX "session_step_response_attempt_step_idx" ON "session_step_response" USING btree ("attempt_id","step_number");
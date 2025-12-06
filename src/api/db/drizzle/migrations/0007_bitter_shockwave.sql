CREATE TYPE "public"."session_entry_point" AS ENUM('daily_assignment', 'module_practice', 'recommended', 'continue_learning');--> statement-breakpoint
CREATE TYPE "public"."session_status" AS ENUM('in_progress', 'reviewing', 'completed', 'abandoned');--> statement-breakpoint
CREATE TABLE "exercise_session" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"module_id" uuid,
	"entry_point" "session_entry_point" NOT NULL,
	"status" "session_status" DEFAULT 'in_progress' NOT NULL,
	"exercise_count" smallint NOT NULL,
	"completed_count" smallint DEFAULT 0 NOT NULL,
	"current_index" smallint DEFAULT 0 NOT NULL,
	"exercise_ids" jsonb NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"completed_at" timestamp with time zone,
	"last_activity_at" timestamp with time zone DEFAULT now() NOT NULL,
	"total_duration_seconds" integer,
	"total_paused_seconds" integer DEFAULT 0 NOT NULL,
	"total_score" smallint,
	"total_points_earned" smallint,
	"total_max_points" smallint,
	"hints_used_total" smallint DEFAULT 0 NOT NULL,
	"daily_assignment_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "exercise_session" ADD CONSTRAINT "exercise_session_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exercise_session" ADD CONSTRAINT "exercise_session_module_id_module_id_fk" FOREIGN KEY ("module_id") REFERENCES "public"."module"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "exercise_session_user_id_idx" ON "exercise_session" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "exercise_session_module_id_idx" ON "exercise_session" USING btree ("module_id");--> statement-breakpoint
CREATE INDEX "exercise_session_status_idx" ON "exercise_session" USING btree ("status");--> statement-breakpoint
CREATE INDEX "exercise_session_started_at_idx" ON "exercise_session" USING btree ("started_at");--> statement-breakpoint
CREATE INDEX "exercise_session_user_status_idx" ON "exercise_session" USING btree ("user_id","status");--> statement-breakpoint
ALTER TABLE "exercise_attempt" ADD CONSTRAINT "exercise_attempt_session_id_exercise_session_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."exercise_session"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "exercise_attempts_session_id_idx" ON "exercise_attempt" USING btree ("session_id");
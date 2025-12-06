CREATE TYPE "public"."fsrs_state" AS ENUM('new', 'learning', 'review', 'relearning');--> statement-breakpoint
CREATE TABLE "assessment_question" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"assessment_type_id" uuid NOT NULL,
	"question_number" smallint NOT NULL,
	"text" text NOT NULL,
	"description" text,
	"question_type" varchar(30) DEFAULT 'likert' NOT NULL,
	"options" jsonb DEFAULT '[]'::jsonb,
	"subscale" varchar(50),
	"weight" numeric(4, 2) DEFAULT '1.00' NOT NULL,
	"reverse_scored" boolean DEFAULT false NOT NULL,
	"max_score" smallint NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "exercise_fsrs_state" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"exercise_id" uuid NOT NULL,
	"stability" numeric(10, 4) DEFAULT '0' NOT NULL,
	"difficulty" numeric(5, 4) DEFAULT '0' NOT NULL,
	"due" timestamp with time zone NOT NULL,
	"last_review" timestamp with time zone,
	"state" "fsrs_state" DEFAULT 'new' NOT NULL,
	"learning_steps" smallint DEFAULT 0 NOT NULL,
	"reps" integer DEFAULT 0 NOT NULL,
	"lapses" integer DEFAULT 0 NOT NULL,
	"elapsed_days" integer DEFAULT 0 NOT NULL,
	"scheduled_days" integer DEFAULT 0 NOT NULL,
	"last_rating" smallint,
	"last_score" smallint,
	"retrievability" numeric(5, 4),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "app_feedback" ADD COLUMN "reference_id" varchar(20) NOT NULL;--> statement-breakpoint
ALTER TABLE "app_feedback" ADD COLUMN "priority" varchar(20);--> statement-breakpoint
ALTER TABLE "app_feedback" ADD COLUMN "device_info" jsonb;--> statement-breakpoint
ALTER TABLE "app_feedback" ADD COLUMN "app_version" varchar(20);--> statement-breakpoint
ALTER TABLE "app_feedback" ADD COLUMN "platform" varchar(20);--> statement-breakpoint
ALTER TABLE "app_feedback" ADD COLUMN "sentiment_score" smallint;--> statement-breakpoint
ALTER TABLE "app_feedback" ADD COLUMN "ip_hash" varchar(64);--> statement-breakpoint
ALTER TABLE "app_feedback" ADD COLUMN "admin_notes" text;--> statement-breakpoint
ALTER TABLE "app_feedback" ADD COLUMN "deleted_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "exercise_feedback" ADD COLUMN "reference_id" varchar(20) NOT NULL;--> statement-breakpoint
ALTER TABLE "exercise_feedback" ADD COLUMN "sentiment_score" smallint;--> statement-breakpoint
ALTER TABLE "exercise_feedback" ADD COLUMN "device_info" jsonb;--> statement-breakpoint
ALTER TABLE "exercise_feedback" ADD COLUMN "app_version" varchar(20);--> statement-breakpoint
ALTER TABLE "exercise_feedback" ADD COLUMN "platform" varchar(20);--> statement-breakpoint
ALTER TABLE "exercise_feedback" ADD COLUMN "status" varchar(20) DEFAULT 'pending' NOT NULL;--> statement-breakpoint
ALTER TABLE "exercise_feedback" ADD COLUMN "admin_notes" text;--> statement-breakpoint
ALTER TABLE "exercise_feedback" ADD COLUMN "deleted_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "exercise_feedback" ADD COLUMN "updated_at" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "user_profile" ADD COLUMN "notification_retention_days" smallint DEFAULT 30 NOT NULL;--> statement-breakpoint
ALTER TABLE "assessment_question" ADD CONSTRAINT "assessment_question_assessment_type_id_assessment_type_id_fk" FOREIGN KEY ("assessment_type_id") REFERENCES "public"."assessment_type"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exercise_fsrs_state" ADD CONSTRAINT "exercise_fsrs_state_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exercise_fsrs_state" ADD CONSTRAINT "exercise_fsrs_state_exercise_id_exercise_id_fk" FOREIGN KEY ("exercise_id") REFERENCES "public"."exercise"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "assessment_question_type_id_idx" ON "assessment_question" USING btree ("assessment_type_id");--> statement-breakpoint
CREATE INDEX "assessment_question_subscale_idx" ON "assessment_question" USING btree ("subscale");--> statement-breakpoint
CREATE INDEX "assessment_question_number_idx" ON "assessment_question" USING btree ("assessment_type_id","question_number");--> statement-breakpoint
CREATE INDEX "exercise_fsrs_state_user_id_idx" ON "exercise_fsrs_state" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "exercise_fsrs_state_exercise_id_idx" ON "exercise_fsrs_state" USING btree ("exercise_id");--> statement-breakpoint
CREATE INDEX "exercise_fsrs_state_due_idx" ON "exercise_fsrs_state" USING btree ("due");--> statement-breakpoint
CREATE INDEX "exercise_fsrs_state_state_idx" ON "exercise_fsrs_state" USING btree ("state");--> statement-breakpoint
CREATE UNIQUE INDEX "exercise_fsrs_state_user_exercise_idx" ON "exercise_fsrs_state" USING btree ("user_id","exercise_id");--> statement-breakpoint
CREATE INDEX "app_feedback_priority_idx" ON "app_feedback" USING btree ("priority");--> statement-breakpoint
CREATE INDEX "app_feedback_reference_id_idx" ON "app_feedback" USING btree ("reference_id");--> statement-breakpoint
CREATE INDEX "app_feedback_ip_hash_idx" ON "app_feedback" USING btree ("ip_hash");--> statement-breakpoint
CREATE INDEX "exercise_feedback_status_idx" ON "exercise_feedback" USING btree ("status");--> statement-breakpoint
CREATE INDEX "exercise_feedback_reference_id_idx" ON "exercise_feedback" USING btree ("reference_id");--> statement-breakpoint
ALTER TABLE "app_feedback" ADD CONSTRAINT "app_feedback_reference_id_unique" UNIQUE("reference_id");--> statement-breakpoint
ALTER TABLE "exercise_feedback" ADD CONSTRAINT "exercise_feedback_reference_id_unique" UNIQUE("reference_id");
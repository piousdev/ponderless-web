CREATE TABLE "ai_evaluation_template" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(100) NOT NULL,
	"description" text,
	"exercise_type" "exercise_type",
	"question_system_prompt" text,
	"question_user_prompt_template" text,
	"evaluation_system_prompt" text,
	"summary_system_prompt" text,
	"model" varchar(50) DEFAULT 'gpt-4o-mini' NOT NULL,
	"temperature" numeric(3, 2) DEFAULT '0.3' NOT NULL,
	"max_tokens_question" integer DEFAULT 500 NOT NULL,
	"max_tokens_evaluation" integer DEFAULT 1000 NOT NULL,
	"classification_rules" jsonb,
	"max_steps" integer DEFAULT 7 NOT NULL,
	"step_config" jsonb,
	"is_default" boolean DEFAULT false NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "exercise" ADD COLUMN "ai_template_id" uuid;--> statement-breakpoint
CREATE INDEX "ai_template_exercise_type_idx" ON "ai_evaluation_template" USING btree ("exercise_type");--> statement-breakpoint
CREATE INDEX "ai_template_is_default_idx" ON "ai_evaluation_template" USING btree ("is_default") WHERE "ai_evaluation_template"."is_default" = true;--> statement-breakpoint
CREATE INDEX "ai_template_active_idx" ON "ai_evaluation_template" USING btree ("active");--> statement-breakpoint
ALTER TABLE "exercise" ADD CONSTRAINT "exercise_ai_template_id_ai_evaluation_template_id_fk" FOREIGN KEY ("ai_template_id") REFERENCES "public"."ai_evaluation_template"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "exercise_ai_template_idx" ON "exercise" USING btree ("ai_template_id");
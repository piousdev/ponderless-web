ALTER TABLE "exercise" ADD COLUMN "sidebar_tips" jsonb DEFAULT '[]'::jsonb;--> statement-breakpoint
ALTER TABLE "exercise" ADD COLUMN "glossary_terms" jsonb DEFAULT '[]'::jsonb;
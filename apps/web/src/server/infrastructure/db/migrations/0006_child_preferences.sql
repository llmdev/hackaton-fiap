CREATE TABLE "child_preferences" (
	"child_id" text PRIMARY KEY NOT NULL,
	"family_id" text NOT NULL,
	"font_size" integer DEFAULT 1 NOT NULL,
	"contrast" text DEFAULT 'standard' NOT NULL,
	"color_mode" text DEFAULT 'light' NOT NULL,
	"palette" text DEFAULT 'sol' NOT NULL,
	"dyslexia_font" boolean DEFAULT false NOT NULL,
	"simple_mode" boolean DEFAULT false NOT NULL,
	"reduced_motion" boolean DEFAULT false NOT NULL,
	"sound" boolean DEFAULT true NOT NULL,
	"updated_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
ALTER TABLE "child_preferences" ADD CONSTRAINT "child_preferences_child_id_children_id_fk" FOREIGN KEY ("child_id") REFERENCES "public"."children"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "child_preferences" ADD CONSTRAINT "child_preferences_family_id_families_id_fk" FOREIGN KEY ("family_id") REFERENCES "public"."families"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "child_preferences_family_id_idx" ON "child_preferences" USING btree ("family_id");
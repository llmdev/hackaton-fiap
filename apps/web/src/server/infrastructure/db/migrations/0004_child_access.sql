CREATE TABLE "child_credentials" (
	"child_id" text PRIMARY KEY NOT NULL,
	"family_id" text NOT NULL,
	"pattern_hash" text,
	"failed_attempts" integer DEFAULT 0 NOT NULL,
	"locked_until" timestamp with time zone,
	"sign_in_without_pattern" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "linked_devices" (
	"id" text PRIMARY KEY NOT NULL,
	"family_id" text NOT NULL,
	"token_hash" text NOT NULL,
	"linked_by" text NOT NULL,
	"linked_at" timestamp with time zone NOT NULL,
	"revoked_at" timestamp with time zone,
	CONSTRAINT "linked_devices_token_hash_unique" UNIQUE("token_hash")
);
--> statement-breakpoint
ALTER TABLE "child_credentials" ADD CONSTRAINT "child_credentials_child_id_children_id_fk" FOREIGN KEY ("child_id") REFERENCES "public"."children"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "child_credentials" ADD CONSTRAINT "child_credentials_family_id_families_id_fk" FOREIGN KEY ("family_id") REFERENCES "public"."families"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "linked_devices" ADD CONSTRAINT "linked_devices_family_id_families_id_fk" FOREIGN KEY ("family_id") REFERENCES "public"."families"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "child_credentials_family_id_idx" ON "child_credentials" USING btree ("family_id");--> statement-breakpoint
CREATE INDEX "linked_devices_family_id_idx" ON "linked_devices" USING btree ("family_id");
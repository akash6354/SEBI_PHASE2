CREATE TABLE "english_drill_attempts" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"drill_id" text NOT NULL,
	"node_id" text NOT NULL,
	"correct" boolean,
	"client_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "english_drill_attempts" ADD CONSTRAINT "english_drill_attempts_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "english_drill_client_idx" ON "english_drill_attempts" USING btree ("user_id","client_id");--> statement-breakpoint
CREATE INDEX "english_drill_user_node_idx" ON "english_drill_attempts" USING btree ("user_id","node_id");
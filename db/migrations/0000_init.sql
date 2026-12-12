CREATE TABLE "app_config" (
	"key" text PRIMARY KEY NOT NULL,
	"value" jsonb NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "attempts" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"question_id" text NOT NULL,
	"chosen_option" text,
	"is_correct" boolean NOT NULL,
	"skipped" boolean DEFAULT false NOT NULL,
	"not_sure" boolean DEFAULT false NOT NULL,
	"confidence" text,
	"time_ms" integer DEFAULT 0 NOT NULL,
	"mode" text NOT NULL,
	"session_id" text,
	"misconception_tag" text,
	"node_ids" text[] DEFAULT '{}' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"client_id" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cards" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"card_type" text NOT NULL,
	"ref_id" text NOT NULL,
	"fsrs" jsonb NOT NULL,
	"due_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "coding_problems" (
	"id" text PRIMARY KEY NOT NULL,
	"node_ids" text[] NOT NULL,
	"title" text NOT NULL,
	"difficulty" text NOT NULL,
	"statement" text NOT NULL,
	"constraints" text NOT NULL,
	"samples" jsonb NOT NULL,
	"hidden_tests" jsonb NOT NULL,
	"time_limit_ms" integer DEFAULT 2000 NOT NULL,
	"memory_limit_mb" integer DEFAULT 256 NOT NULL,
	"starter" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"verified" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "coding_submissions" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"problem_id" text NOT NULL,
	"language" text NOT NULL,
	"code" text NOT NULL,
	"verdict" text NOT NULL,
	"details" jsonb,
	"mock_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "daily_plans" (
	"user_id" integer NOT NULL,
	"date" date NOT NULL,
	"items" jsonb NOT NULL,
	"completed" jsonb DEFAULT '{}'::jsonb NOT NULL,
	CONSTRAINT "daily_plans_user_id_date_pk" PRIMARY KEY("user_id","date")
);
--> statement-breakpoint
CREATE TABLE "doubts" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"question_id" text NOT NULL,
	"node_id" text NOT NULL,
	"attempt_client_id" text,
	"chosen_option" text,
	"correct_option" text,
	"time_ms" integer DEFAULT 0 NOT NULL,
	"confidence" text,
	"mode" text NOT NULL,
	"kind" text NOT NULL,
	"misconception_tag" text,
	"user_reason" text,
	"notes" text DEFAULT '' NOT NULL,
	"ai_thread" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"status" text DEFAULT 'open' NOT NULL,
	"resolve_progress" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"resolved_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "flashcards" (
	"id" text PRIMARY KEY NOT NULL,
	"node_id" text NOT NULL,
	"front" text NOT NULL,
	"back" text NOT NULL,
	"tags" text[] DEFAULT '{}' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "grammar_errors" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"category" text NOT NULL,
	"original" text NOT NULL,
	"corrected" text NOT NULL,
	"submission_id" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "issue_reports" (
	"id" serial PRIMARY KEY NOT NULL,
	"question_id" text NOT NULL,
	"user_id" integer,
	"kind" text NOT NULL,
	"note" text DEFAULT '' NOT NULL,
	"status" text DEFAULT 'open' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "lessons" (
	"node_id" text PRIMARY KEY NOT NULL,
	"mdx_path" text NOT NULL,
	"sections" jsonb NOT NULL,
	"worked_examples" integer DEFAULT 0 NOT NULL,
	"version" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "mocks" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"kind" text NOT NULL,
	"config_snapshot" jsonb NOT NULL,
	"question_ids" text[] NOT NULL,
	"answers" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"submitted_at" timestamp with time zone,
	"score" jsonb,
	"analysis" jsonb
);
--> statement-breakpoint
CREATE TABLE "question_templates" (
	"id" text PRIMARY KEY NOT NULL,
	"node_ids" text[] NOT NULL,
	"type" text NOT NULL,
	"difficulty" text NOT NULL,
	"languages" text[] NOT NULL,
	"module_path" text NOT NULL,
	"version" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "questions" (
	"id" text PRIMARY KEY NOT NULL,
	"group_id" text NOT NULL,
	"node_ids" text[] NOT NULL,
	"subconcept_tags" text[] NOT NULL,
	"type" text NOT NULL,
	"difficulty" text NOT NULL,
	"language" text,
	"stem" text NOT NULL,
	"code" text,
	"options" jsonb NOT NULL,
	"explanation" text NOT NULL,
	"watched_vars" text[] DEFAULT '{}' NOT NULL,
	"line_tags" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"trace" jsonb,
	"misconception_targets" text[] DEFAULT '{}' NOT NULL,
	"source" text NOT NULL,
	"template_id" text,
	"seed" integer,
	"params" jsonb,
	"verified" boolean DEFAULT false NOT NULL,
	"verified_at" timestamp with time zone,
	"verification_log" jsonb,
	"status" text DEFAULT 'active' NOT NULL,
	"content_hash" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "seen_instances" (
	"user_id" integer NOT NULL,
	"question_id" text NOT NULL,
	"first_seen_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "seen_instances_user_id_question_id_pk" PRIMARY KEY("user_id","question_id")
);
--> statement-breakpoint
CREATE TABLE "practice_sessions" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"mode" text NOT NULL,
	"node_id" text,
	"state" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"finished_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "syllabus_nodes" (
	"id" text PRIMARY KEY NOT NULL,
	"track" text NOT NULL,
	"parent_id" text,
	"title" text NOT NULL,
	"weight" real DEFAULT 0 NOT NULL,
	"tier" text NOT NULL,
	"is_leaf" boolean DEFAULT true NOT NULL,
	"prerequisites" text[] DEFAULT '{}' NOT NULL,
	"subconcepts" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"applicable_types" text[] DEFAULT '{}' NOT NULL,
	"applicable_languages" text[] DEFAULT '{}' NOT NULL,
	"order" integer DEFAULT 0 NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"key_points" text[] DEFAULT '{}' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "topic_progress" (
	"user_id" integer NOT NULL,
	"node_id" text NOT NULL,
	"state" text DEFAULT 'not_started' NOT NULL,
	"lesson_progress" jsonb DEFAULT '{"sectionsOpened":[],"examplesStepped":[]}'::jsonb NOT NULL,
	"coverage" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"rolling_accuracy" real,
	"fsrs" jsonb,
	"due_at" timestamp with time zone,
	"suspect" boolean DEFAULT false NOT NULL,
	"weak_reasons" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"weak_focus" jsonb,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "topic_progress_user_id_node_id_pk" PRIMARY KEY("user_id","node_id")
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" serial PRIMARY KEY NOT NULL,
	"username" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"settings" jsonb DEFAULT '{}'::jsonb NOT NULL,
	CONSTRAINT "users_username_unique" UNIQUE("username")
);
--> statement-breakpoint
CREATE TABLE "writing_submissions" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"task_id" text NOT NULL,
	"text" text NOT NULL,
	"word_count" integer NOT NULL,
	"wpm" real,
	"scores" jsonb,
	"feedback" jsonb,
	"checks" jsonb,
	"version" integer DEFAULT 1 NOT NULL,
	"parent_submission_id" integer,
	"is_draft" boolean DEFAULT false NOT NULL,
	"client_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "writing_tasks" (
	"id" text PRIMARY KEY NOT NULL,
	"kind" text NOT NULL,
	"content" jsonb NOT NULL,
	"node_ids" text[] NOT NULL
);
--> statement-breakpoint
ALTER TABLE "attempts" ADD CONSTRAINT "attempts_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cards" ADD CONSTRAINT "cards_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "coding_submissions" ADD CONSTRAINT "coding_submissions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "daily_plans" ADD CONSTRAINT "daily_plans_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "doubts" ADD CONSTRAINT "doubts_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "grammar_errors" ADD CONSTRAINT "grammar_errors_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "issue_reports" ADD CONSTRAINT "issue_reports_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mocks" ADD CONSTRAINT "mocks_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "seen_instances" ADD CONSTRAINT "seen_instances_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "practice_sessions" ADD CONSTRAINT "practice_sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "topic_progress" ADD CONSTRAINT "topic_progress_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "writing_submissions" ADD CONSTRAINT "writing_submissions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "attempts_client_idx" ON "attempts" USING btree ("user_id","client_id");--> statement-breakpoint
CREATE INDEX "attempts_user_time_idx" ON "attempts" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "cards_ref_idx" ON "cards" USING btree ("user_id","card_type","ref_id");--> statement-breakpoint
CREATE INDEX "doubts_user_idx" ON "doubts" USING btree ("user_id","status");--> statement-breakpoint
CREATE INDEX "questions_type_idx" ON "questions" USING btree ("type","difficulty");--> statement-breakpoint
CREATE INDEX "questions_status_idx" ON "questions" USING btree ("status","verified");
CREATE TABLE IF NOT EXISTS "bug_reports" (
	"id" serial PRIMARY KEY NOT NULL,
	"created_at" timestamp with time zone DEFAULT now(),
	"user_id" integer,
	"report_type" varchar(20) NOT NULL,
	"title" text NOT NULL,
	"description" text NOT NULL
);

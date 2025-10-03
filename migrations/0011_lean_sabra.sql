ALTER TABLE "comment_reports" ADD COLUMN "deleted" boolean DEFAULT false;--> statement-breakpoint
ALTER TABLE "comment_reports" ADD COLUMN "deleted_at" timestamp;--> statement-breakpoint
ALTER TABLE "post_reports" ADD COLUMN "deleted" boolean DEFAULT false;--> statement-breakpoint
ALTER TABLE "post_reports" ADD COLUMN "deleted_at" timestamp;
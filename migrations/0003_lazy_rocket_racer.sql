ALTER TYPE "public"."post_statuses" ADD VALUE 'ai-review' BEFORE 'active';--> statement-breakpoint
ALTER TYPE "public"."post_statuses" ADD VALUE 'poster-review' BEFORE 'active';--> statement-breakpoint
ALTER TYPE "public"."post_statuses" ADD VALUE 'staff-review' BEFORE 'expired';--> statement-breakpoint
ALTER TYPE "public"."post_statuses" ADD VALUE 'archived' BEFORE 'deleted';--> statement-breakpoint
COMMIT;
ALTER TABLE "posts" ALTER COLUMN "status" SET DEFAULT 'ai-review';
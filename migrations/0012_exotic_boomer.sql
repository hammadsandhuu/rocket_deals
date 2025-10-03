-- First add the column without NOT NULL constraint
ALTER TABLE "comment_reports" ADD COLUMN "post_id" integer;

-- Update all existing comment_reports with the correct post_id from comments
UPDATE comment_reports cr
SET post_id = c.post_id
FROM comments c
WHERE cr.comment_id = c.id;

-- Now add the NOT NULL constraint
ALTER TABLE "comment_reports" ALTER COLUMN "post_id" SET NOT NULL;

-- Add the foreign key constraint
DO $$ BEGIN
 ALTER TABLE "comment_reports" ADD CONSTRAINT "comment_reports_post_id_posts_id_fk" FOREIGN KEY ("post_id") REFERENCES "public"."posts"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;

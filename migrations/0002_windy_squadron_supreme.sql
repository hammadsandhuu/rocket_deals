ALTER TABLE "posts" ALTER COLUMN "price" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "posts" ADD COLUMN "subtitle" text;
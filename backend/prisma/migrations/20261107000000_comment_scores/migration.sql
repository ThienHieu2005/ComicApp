ALTER TABLE "public"."comments" ADD COLUMN "score" INTEGER;
ALTER TABLE "public"."comments" ADD CONSTRAINT "comments_score_check" CHECK ("score" IS NULL OR "score" BETWEEN 1 AND 5);

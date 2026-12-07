BEGIN;
SET LOCAL lock_timeout = '5s';
ALTER TABLE "public"."coin_transactions" DROP CONSTRAINT "coin_transactions_amount_check";
ALTER TABLE "public"."coin_transactions" ADD CONSTRAINT "coin_transactions_amount_check" CHECK (
  ("kind" = 'CHECK_IN' AND "amount" = 10) OR
  ("kind" = 'READ_THREE' AND "amount" = 20) OR
  ("kind" = 'FAVORITE' AND "amount" = 5) OR
  ("kind" = 'READ_TEN' AND "amount" = 30) OR
  ("kind" = 'BOOKMARK' AND "amount" = 5) OR
  ("kind" = 'UNLOCK' AND "amount" BETWEEN -100000 AND -1)
);
ALTER TABLE "public"."coin_daily_activities" DROP CONSTRAINT "coin_daily_activities_kind_check";
ALTER TABLE "public"."coin_daily_activities" ADD CONSTRAINT "coin_daily_activities_kind_check" CHECK ("kind" IN ('READ', 'FAVORITE', 'BOOKMARK'));
COMMIT;

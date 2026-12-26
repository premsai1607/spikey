-- AlterTable
ALTER TABLE "reports" ADD COLUMN     "created_at" TIMESTAMP(3),
ADD COLUMN     "emailed_at" TIMESTAMP(3),
ADD COLUMN     "week_end" TIMESTAMP(3);

-- CreateIndex
CREATE UNIQUE INDEX "reports_user_id_week_end_key" ON "reports"("user_id", "week_end");


-- Taken off the price list earlier because it was not built. Now it is.
UPDATE "plans" SET "features" = array_prepend('Weekly reports and alerts', "features") WHERE "id" IN ('pro', 'business') AND NOT 'Weekly reports and alerts' = ANY("features");
INSERT INTO "audit_logs" ("action", "detail") VALUES ('Changed pro plan', 'features: added Weekly reports and alerts'), ('Changed business plan', 'features: added Weekly reports and alerts');

-- AlterTable
ALTER TABLE "orders" ADD COLUMN     "payment_id" TEXT,
ADD COLUMN     "subscription_id" INTEGER;

-- CreateTable
CREATE TABLE "subscriptions" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER,
    "provider_id" TEXT NOT NULL,
    "plan" "Plan",
    "add_ons" TEXT[],
    "amount" INTEGER NOT NULL,
    "promo_code" TEXT,
    "months" INTEGER,
    "status" TEXT NOT NULL DEFAULT 'created',
    "paid_count" INTEGER NOT NULL DEFAULT 0,
    "starts_at" TIMESTAMP(3) NOT NULL,
    "paid_until" TIMESTAMP(3),
    "granted" BOOLEAN NOT NULL DEFAULT false,
    "reminded_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "subscriptions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "provider_plans" (
    "key" TEXT NOT NULL,
    "provider_id" TEXT NOT NULL,

    CONSTRAINT "provider_plans_pkey" PRIMARY KEY ("key")
);

-- CreateIndex
CREATE UNIQUE INDEX "subscriptions_provider_id_key" ON "subscriptions"("provider_id");

-- CreateIndex
CREATE INDEX "subscriptions_user_id_idx" ON "subscriptions"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "orders_payment_id_key" ON "orders"("payment_id");

-- AddForeignKey
ALTER TABLE "orders" ADD CONSTRAINT "orders_subscription_id_fkey" FOREIGN KEY ("subscription_id") REFERENCES "subscriptions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subscriptions" ADD CONSTRAINT "subscriptions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- Nothing is delivered for this one yet, so it must not take money.
UPDATE "add_ons" SET "active" = false WHERE "id" = 'deep-dive';
INSERT INTO "audit_logs" ("action", "detail") VALUES ('Changed add-on deep-dive', 'active: true to false, because the report cannot be delivered yet');

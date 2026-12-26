-- DropForeignKey
ALTER TABLE "orders" DROP CONSTRAINT "orders_user_id_fkey";

-- AlterTable
ALTER TABLE "orders" ADD COLUMN     "promo_code" TEXT,
ALTER COLUMN "user_id" DROP NOT NULL;

-- AlterTable
ALTER TABLE "sessions" ADD COLUMN     "admin_id" INTEGER;

-- CreateTable
CREATE TABLE "plans" (
    "id" "Plan" NOT NULL,
    "price" INTEGER NOT NULL,
    "competitors" INTEGER,
    "agents" INTEGER NOT NULL,
    "daily_calls" INTEGER NOT NULL,
    "features" TEXT[],

    CONSTRAINT "plans_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "add_ons" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "note" TEXT NOT NULL,
    "price" INTEGER NOT NULL,
    "once" BOOLEAN NOT NULL DEFAULT false,
    "agents" INTEGER NOT NULL DEFAULT 0,
    "active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "add_ons_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "promos" (
    "code" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "percent" INTEGER NOT NULL,
    "months" INTEGER NOT NULL,
    "plans" "Plan"[],
    "ends_at" TIMESTAMP(3),
    "max_uses" INTEGER,
    "used" INTEGER NOT NULL DEFAULT 0,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "featured" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "promos_pkey" PRIMARY KEY ("code")
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "id" SERIAL NOT NULL,
    "admin_id" INTEGER,
    "action" TEXT NOT NULL,
    "detail" TEXT NOT NULL DEFAULT '',
    "target_user_id" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "audit_logs_target_user_id_idx" ON "audit_logs"("target_user_id");

-- AddForeignKey
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_admin_id_fkey" FOREIGN KEY ("admin_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "orders" ADD CONSTRAINT "orders_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_admin_id_fkey" FOREIGN KEY ("admin_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- The prices, limits and offer the app had in its code until now.
INSERT INTO "plans" ("id", "price", "competitors", "agents", "daily_calls", "features") VALUES
  ('free', 0, 3, 0, 20, ARRAY['Basic AI recommendations', 'Monthly summary']),
  ('pro', 2999, 20, 5, 60, ARRAY['Weekly reports and alerts']),
  ('business', 9999, NULL, 25, 120, ARRAY['Real-time monitoring', 'Team seats and API']);
INSERT INTO "add_ons" ("id", "name", "note", "price", "once", "agents") VALUES
  ('agents', 'Extra agents pack', '5 more agents to track more competitors', 799, false, 5),
  ('report', 'Monthly custom report', 'One deep-dive report every month', 499, false, 0),
  ('realtime', 'Real-time monitoring', 'Hourly checks instead of daily', 1299, false, 0),
  ('deep-dive', 'Competitor deep-dive report', 'One-time report for new members', 99, true, 0);
-- Ends with the last second of 31 December 2026 in India.
INSERT INTO "promos" ("code", "label", "percent", "months", "plans", "ends_at", "featured") VALUES
  ('XMAS50', 'Christmas launch', 50, 3, ARRAY['pro', 'business']::"Plan"[], '2026-12-31 18:29:59', true);

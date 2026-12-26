-- AlterTable
ALTER TABLE "agents" ADD COLUMN     "checks" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "last_error" TEXT,
ADD COLUMN     "last_run_at" TIMESTAMP(3),
ADD COLUMN     "next_run_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- AlterTable
ALTER TABLE "alerts" ADD COLUMN     "agent_id" INTEGER,
ADD COLUMN     "created_at" TIMESTAMP(3),
ADD COLUMN     "detail" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "source" TEXT,
ALTER COLUMN "day" SET DEFAULT '',
ALTER COLUMN "time" SET DEFAULT '';

-- AlterTable
ALTER TABLE "competitors" ADD COLUMN     "watch" JSONB,
ADD COLUMN     "watched_at" TIMESTAMP(3);

-- CreateIndex
CREATE INDEX "agents_active_next_run_at_idx" ON "agents"("active", "next_run_at");

-- CreateIndex
CREATE INDEX "alerts_agent_id_idx" ON "alerts"("agent_id");

-- AddForeignKey
ALTER TABLE "alerts" ADD CONSTRAINT "alerts_agent_id_fkey" FOREIGN KEY ("agent_id") REFERENCES "agents"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Start the agents that already exist. The column holds UTC, whatever time zone the server is in.
UPDATE "agents" SET "next_run_at" = now() AT TIME ZONE 'UTC';

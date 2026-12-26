-- AlterTable
ALTER TABLE "competitors" ADD COLUMN     "social" JSONB;

-- CreateTable
CREATE TABLE "follower_counts" (
    "id" SERIAL NOT NULL,
    "competitor_id" INTEGER NOT NULL,
    "platform" TEXT NOT NULL,
    "handle" TEXT NOT NULL,
    "count" INTEGER NOT NULL,
    "alerted" BOOLEAN NOT NULL DEFAULT false,
    "read_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "follower_counts_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "follower_counts_competitor_id_platform_read_at_idx" ON "follower_counts"("competitor_id", "platform", "read_at");

-- CreateIndex
CREATE INDEX "follower_counts_read_at_idx" ON "follower_counts"("read_at");

-- AddForeignKey
ALTER TABLE "follower_counts" ADD CONSTRAINT "follower_counts_competitor_id_fkey" FOREIGN KEY ("competitor_id") REFERENCES "competitors"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- AlterTable
ALTER TABLE "users" ADD COLUMN     "is_super_admin" BOOLEAN NOT NULL DEFAULT false;


-- Until now every admin could do everything, so they keep that.
UPDATE "users" SET "is_super_admin" = true WHERE "is_admin";

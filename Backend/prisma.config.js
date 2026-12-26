import { existsSync } from "node:fs";
import { defineConfig } from "prisma/config";

// Prisma does not read .env by itself. Variables that are already set win.
if (existsSync(".env")) process.loadEnvFile();

export default defineConfig({
  schema: "prisma/schema.prisma",
  // Empty is fine for `prisma generate`, which needs no database.
  datasource: { url: process.env.DATABASE_URL ?? "" },
});

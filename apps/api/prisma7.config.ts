import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    // Migrations use DIRECT_URL (port 5432 on Supabase); runtime uses DATABASE_URL (pooler 6543) via @prisma/adapter-pg.
    url: process.env["DIRECT_URL"] || process.env["DATABASE_URL"],
  },
});

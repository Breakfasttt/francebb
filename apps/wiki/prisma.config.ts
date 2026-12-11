/**
 * Configuration Prisma du wiki des règles. L'adresse de la base vient de WIKI_DATABASE_URL :
 * en local, écrite dans .env.local par scripts/local-postgres.mjs (pnpm db:start) ; en production, variable de Vercel.
 */
import { existsSync } from "node:fs";
import { defineConfig } from "prisma/config";

for (const file of [".env.local", ".env"]) if (existsSync(file)) process.loadEnvFile(file);

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: {
    // Migrations : connexion directe (WIKI_DIRECT_URL) si WIKI_DATABASE_URL est l'adresse « -pooler » de Neon (voir DEPLOY.md)
    url: process.env.WIKI_DIRECT_URL || process.env.WIKI_DATABASE_URL,
    shadowDatabaseUrl: process.env.SHADOW_DATABASE_URL,
  },
});

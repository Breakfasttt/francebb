import { loadEnvConfig } from "@next/env";
import { defineConfig } from "prisma/config";

loadEnvConfig(process.cwd());

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    // Commandes Prisma (migrate deploy au déploiement) : connexion directe. En production, DATABASE_URL peut être
    // l'adresse « -pooler » de Neon, plus rapide pour le site mais déconseillée pour les migrations ; DIRECT_URL donne
    // alors l'adresse directe. Sans DIRECT_URL (en local), DATABASE_URL sert aux deux.
    url: process.env.DIRECT_URL || process.env.DATABASE_URL,
    // Base « fantôme » vide, utilisée seulement pour vérifier les migrations (prisma migrate diff, en CI)
    shadowDatabaseUrl: process.env.SHADOW_DATABASE_URL,
  },
});

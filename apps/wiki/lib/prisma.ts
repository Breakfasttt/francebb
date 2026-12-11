/**
 * Client Prisma de la base du wiki (WIKI_DATABASE_URL : Postgres local en développement, Neon en production).
 * Base distincte de celles du site et du hub.
 */
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/prisma/generated-client";

const createClient = () => new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.WIKI_DATABASE_URL }) });

const globalForPrisma = globalThis as unknown as { wikiPrisma?: ReturnType<typeof createClient> };

export const prisma = globalForPrisma.wikiPrisma ?? createClient();
if (process.env.NODE_ENV !== "production") globalForPrisma.wikiPrisma = prisma;

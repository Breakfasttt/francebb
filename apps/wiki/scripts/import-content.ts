/**
 * Import des fiches préparées dans le dépôt (apps/wiki/content/<rubrique>/<slug>.txt) dans la base du wiki (carte 229).
 *
 * Lancement, depuis apps/wiki :
 *   node --env-file=.env.local --experimental-strip-types --no-warnings --import ../../scripts/test-loader/alias-loader.mjs scripts/import-content.ts [--dry-run]
 *   (en production, `--env-file` désigne le fichier qui contient WIKI_DATABASE_URL de la base visée)
 *
 * Règles :
 * - une page est retrouvée par son adresse (slug) : relancer l'import ne crée jamais de doublon ;
 * - une page dont une version a été écrite par un membre n'est plus touchée : l'import n'écrase jamais une
 *   modification humaine (le script le signale) ;
 * - sinon, si la fiche a changé depuis le dernier import, une nouvelle version validée « Import » est publiée ;
 * - rien n'est supprimé.
 * Sur une base réelle (production), seulement avec l'accord du responsable, après lecture du skill database-ops.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { prisma } from "@/lib/prisma";
import { parseContentFile, type ContentFile } from "@/lib/contentFile";
import { cleanFields } from "@/lib/entryFields";
import { publishRevision } from "@/lib/review";

const CONTENT_DIR = path.resolve("content");
const dryRun = process.argv.includes("--dry-run");
const IMPORT_SOURCE = "saisie du livre";

function readFiles(): ContentFile[] {
  const files: ContentFile[] = [];
  for (const section of readdirSync(CONTENT_DIR)) {
    const dir = path.join(CONTENT_DIR, section);
    if (!statSync(dir).isDirectory()) continue;
    for (const name of readdirSync(dir).filter((file) => file.endsWith(".txt"))) {
      const result = parseContentFile(name.slice(0, -4), readFileSync(path.join(dir, name), "utf-8"));
      if (!result.ok) {
        console.error(`ERREUR ${section}/${name} : ${result.error}`);
        process.exitCode = 1;
        continue;
      }
      files.push(result.file);
    }
  }
  return files;
}

/** Valeur JSON aux clés triées : Postgres (jsonb) ne garde pas l'ordre des clés d'un objet. */
function sorted(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sorted);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value as Record<string, unknown>).sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => [k, sorted(v)]));
  }
  return value;
}
const same = (a: unknown, b: unknown) => JSON.stringify(sorted(a)) === JSON.stringify(sorted(b));

async function main() {
  const files = readFiles();
  const counts = { created: 0, updated: 0, unchanged: 0, human: 0, invalid: 0 };

  for (const file of files) {
    const fields = cleanFields(file.type, file.fields);
    if (!fields.ok) {
      console.error(`ERREUR ${file.slug} : ${fields.error}`);
      counts.invalid++;
      continue;
    }
    const existing = await prisma.entry.findUnique({
      where: { slug: file.slug },
      select: {
        id: true,
        type: true,
        currentRevision: { select: { title: true, officialText: true, translation: true, body: true, tips: true, history: true, sourceKind: true, sourceRef: true, fields: true } },
        _count: { select: { revisions: { where: { authorId: { not: null } } } } },
      },
    });
    if (existing && existing.type !== file.type) {
      console.error(`ERREUR ${file.slug} : la page existe déjà dans une autre rubrique (${existing.type})`);
      counts.invalid++;
      continue;
    }
    if (existing && existing._count.revisions > 0) {
      counts.human++;
      continue;
    }
    const content = { title: file.title, officialText: file.officialText, translation: file.translation, body: file.body, tips: file.tips, history: file.history, sourceKind: file.sourceKind, sourceRef: file.sourceRef, fields: fields.fields };
    if (existing?.currentRevision && same(existing.currentRevision, content)) {
      counts.unchanged++;
      continue;
    }
    if (existing) counts.updated++;
    else counts.created++;
    if (dryRun) continue;
    await prisma.$transaction(async (tx) => {
      const entry = existing ?? (await tx.entry.create({ data: { type: file.type, slug: file.slug, title: file.title }, select: { id: true } }));
      await tx.entry.update({ where: { id: entry.id }, data: { sortKey: file.sortKey } });
      const revision = await tx.revision.create({ data: { ...content, entryId: entry.id, importSource: IMPORT_SOURCE, summary: "Import des fiches du dépôt" }, select: { id: true } });
      await publishRevision(tx, revision.id, null, null);
    });
  }

  // Deuxième passage : pages parentes (une équipe pour ses joueurs), une fois toutes les pages créées
  if (!dryRun) {
    for (const file of files.filter((f) => f.parent)) {
      const parent = await prisma.entry.findUnique({ where: { slug: file.parent! }, select: { id: true } });
      if (!parent) console.error(`ATTENTION ${file.slug} : page parente « ${file.parent} » introuvable`);
      else await prisma.entry.update({ where: { slug: file.slug }, data: { parentId: parent.id } });
    }
  }

  console.log(`${dryRun ? "[essai] " : ""}${files.length} fiches : ${counts.created} créées, ${counts.updated} mises à jour, ${counts.unchanged} inchangées, ${counts.human} modifiées par des membres (laissées), ${counts.invalid} en erreur.`);
}

await main();
await prisma.$disconnect();

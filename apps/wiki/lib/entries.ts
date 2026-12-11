/**
 * Lectures du wiki (carte 229) : rubriques, listes, page avec sa version courante, précisions FAQ et NAF, pages qui
 * la citent. Une page masquée ou sans version validée n'est jamais montrée au public.
 */
import { prisma } from "@/lib/prisma";
import { entryPath, slugify, type EntryTypeName } from "@/lib/entryTypes";
import { BBCODE_TAG_PATTERN, HEADLINE_OPTIONS } from "@bbfrance/search";

/** Réglage : tout le texte de Games Workshop est-il masqué (demande de retrait) ? */
export async function isGwContentHidden(): Promise<boolean> {
  const setting = await prisma.wikiSetting.findUnique({ where: { key: "gwContentHidden" } });
  return setting?.value === true;
}

const PUBLISHED = { hidden: false, currentRevisionId: { not: null } } as const;

/** Nombre de pages publiées par rubrique. */
export async function countByType(): Promise<Map<EntryTypeName, number>> {
  const rows = await prisma.entry.groupBy({ by: ["type"], where: PUBLISHED, _count: { _all: true } });
  return new Map(rows.map((row) => [row.type as EntryTypeName, row._count._all]));
}

const REVISION_SELECT = {
  id: true,
  title: true,
  officialText: true,
  sourceKind: true,
  sourceRef: true,
  translation: true,
  body: true,
  tips: true,
  history: true,
  fields: true,
  createdAt: true,
  reviewedAt: true,
  author: { select: { name: true } },
} as const;

/** Une page publiée de la rubrique, avec tout ce que sa fiche affiche. */
export async function getEntryPage(type: EntryTypeName, slug: string) {
  const entry = await prisma.entry.findFirst({
    where: { type, slug, ...PUBLISHED },
    select: {
      id: true,
      slug: true,
      title: true,
      type: true,
      updatedAt: true,
      currentRevision: { select: REVISION_SELECT },
      parent: { select: { slug: true, title: true, type: true } },
      children: { where: PUBLISHED, orderBy: [{ sortKey: "asc" }, { title: "asc" }], select: { slug: true, title: true, type: true, currentRevision: { select: { fields: true } } } },
      linksTo: {
        where: { from: PUBLISHED },
        select: { kind: true, from: { select: { slug: true, title: true, type: true, currentRevision: { select: REVISION_SELECT } } } },
      },
      _count: { select: { revisions: { where: { status: "PENDING" } } } },
    },
  });
  return entry;
}

/** Type d'une page publiée, pour les liens [wiki=slug] (route /fiche/[slug]). */
export async function findEntryType(slug: string) {
  return prisma.entry.findFirst({ where: { slug, ...PUBLISHED }, select: { type: true, slug: true } });
}

/** Une page, publiée ou non, pour la modifier. */
export async function getEntryForEdit(type: EntryTypeName, slug: string) {
  return prisma.entry.findFirst({
    where: { type, slug, hidden: false },
    select: { id: true, slug: true, title: true, type: true, currentRevision: { select: { ...REVISION_SELECT, id: true } } },
  });
}

/** Recherche plein texte dans les versions courantes (colonne searchVector, configuration french_unaccent). */
export async function searchEntries(q: string, limit = 30) {
  if (q.trim().length < 2) return [];
  return prisma.$queryRaw<{ slug: string; title: string; type: EntryTypeName; headline: string }[]>`
    WITH query AS (SELECT websearch_to_tsquery('french_unaccent', ${q}) AS tsq)
    SELECT e."slug", e."title", e."type"::text AS "type",
      ts_headline('french_unaccent', regexp_replace(r."officialText" || ' ' || r."translation" || ' ' || r."body", ${BBCODE_TAG_PATTERN}, ' ', 'g'), query.tsq, ${HEADLINE_OPTIONS}) AS headline
    FROM "Entry" AS e
    JOIN "Revision" AS r ON r."id" = e."currentRevisionId"
    CROSS JOIN query
    WHERE e."hidden" = false AND r."searchVector" @@ query.tsq
    ORDER BY ts_rank(r."searchVector", query.tsq) DESC, e."title" ASC
    LIMIT ${limit}`;
}

/** Adresses des pages publiées parmi des noms (compétences d'un joueur, règles spéciales d'une équipe…). */
export async function linksForNames(names: string[]): Promise<Map<string, string>> {
  const slugs = [...new Set(names.map((name) => slugify(name.replace(/\s*\(.*\)$/, ""))))];
  if (slugs.length === 0) return new Map();
  const entries = await prisma.entry.findMany({ where: { slug: { in: slugs }, ...PUBLISHED }, select: { slug: true, type: true } });
  return new Map(entries.map((entry) => [entry.slug, entryPath(entry.type as EntryTypeName, entry.slug)]));
}

export type IndexEntry = { slug: string; title: string; type: EntryTypeName; sortKey: number | null; parentSlug: string | null; fields: Record<string, unknown> };

/**
 * Toutes les pages publiées, avec leurs champs : de quoi construire les portails de l'accueil et les boîtes de
 * navigation en bas des pages. Quelques centaines de lignes courtes, en une seule requête.
 */
export async function getWikiIndex(): Promise<IndexEntry[]> {
  const entries = await prisma.entry.findMany({
    where: PUBLISHED,
    orderBy: [{ sortKey: { sort: "asc", nulls: "last" } }, { title: "asc" }],
    select: { slug: true, title: true, type: true, sortKey: true, parent: { select: { slug: true } }, currentRevision: { select: { fields: true } } },
  });
  return entries.map((entry) => ({
    slug: entry.slug,
    title: entry.title,
    type: entry.type as EntryTypeName,
    sortKey: entry.sortKey,
    parentSlug: entry.parent?.slug ?? null,
    fields: (entry.currentRevision?.fields ?? {}) as Record<string, unknown>,
  }));
}

/** Chiffres du wiki pour l'en-tête de l'accueil. */
export async function getWikiStats() {
  const [pages, edits, members, pending] = await Promise.all([
    prisma.entry.count({ where: PUBLISHED }),
    prisma.revision.count({ where: { status: "APPROVED", authorId: { not: null } } }),
    prisma.wikiMember.count({ where: { isBanned: false } }),
    prisma.revision.count({ where: { status: "PENDING" } }),
  ]);
  return { pages, edits, members, pending };
}

/** Dernières versions validées (modifications récentes). */
export async function getRecentChanges(take: number) {
  return prisma.revision.findMany({
    where: { status: "APPROVED", entry: PUBLISHED },
    orderBy: { reviewedAt: "desc" },
    take,
    select: { id: true, title: true, summary: true, reviewedAt: true, importSource: true, author: { select: { name: true } }, entry: { select: { slug: true, type: true } } },
  });
}

/** Une page publiée tirée au hasard. */
export async function getRandomEntry() {
  const count = await prisma.entry.count({ where: PUBLISHED });
  if (count === 0) return null;
  return prisma.entry.findFirst({ where: PUBLISHED, skip: Math.floor(Math.random() * count), select: { slug: true, type: true } });
}

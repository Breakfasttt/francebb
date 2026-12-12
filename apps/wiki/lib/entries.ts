/**
 * Lectures du wiki (carte 229) : rubriques, listes, page avec sa version courante, précisions FAQ et NAF, pages qui
 * la citent. Une page masquée ou sans version validée n'est jamais montrée au public.
 */
import { prisma } from "@/lib/prisma";
import { ENTRY_TYPES, builtinSectionOf, entryPath, linkSlugCandidates, sectionEntrySlug, typeInfo, viewPath, type EntryTypeName } from "@/lib/entryTypes";
import { parseRedirect } from "@/lib/entryFields";
import { SECTION_GROUPS } from "@/lib/sectionGroups";
import { SECTION_IMAGES } from "@/lib/sectionImages";
import type { Rubric, SectionSettings } from "@/lib/sections";
import { plainExcerpt } from "@/lib/preview";
import { sectionText } from "@/lib/wikiText";
import { BBCODE_TAG_PATTERN, HEADLINE_OPTIONS, INLINE_BBCODE_TAG_PATTERN } from "@bbfrance/search";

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
  return prisma.entry.findFirst({ where: { slug, ...PUBLISHED }, select: { type: true, slug: true, currentRevision: { select: { fields: true } } } });
}

/** Nombre de renvois suivis à la suite au plus : un renvoi vers un renvoi reste possible, une boucle non. */
const MAX_REDIRECTS = 3;

/**
 * Où mène une page (carte 232) : son adresse, ou, si c'est une page-renvoi, l'adresse de la page visée avec son
 * repère. null si la page n'existe pas. Un renvoi vers une page absente, ou une boucle, s'arrête sur la dernière
 * page trouvée.
 */
export async function resolveEntryPath(slug: string): Promise<string | null> {
  let current = await findEntryType(slug);
  if (!current) return null;
  let anchor: string | null = null;
  const seen = new Set([current.slug]);
  for (let hop = 0; hop < MAX_REDIRECTS; hop++) {
    const target = parseRedirect(((current.currentRevision?.fields ?? {}) as Record<string, unknown>).redirect);
    if (!target || seen.has(target.slug)) break;
    const next = await findEntryType(target.slug);
    if (!next) break;
    seen.add(next.slug);
    current = next;
    anchor = target.anchor;
  }
  return `${viewPath(current.type as EntryTypeName, current.slug)}${anchor ? `#${anchor}` : ""}`;
}

/**
 * Toutes les rubriques (carte 232) : celles d'origine (une par sorte de page, réglée par sa page `rubrique-…`, même
 * absente de la base) et celles créées par les membres.
 */
export async function getRubrics(): Promise<Rubric[]> {
  const pages = await prisma.entry.findMany({ where: { type: "SECTION", ...PUBLISHED }, orderBy: [{ sortKey: { sort: "asc", nulls: "last" } }, { title: "asc" }], select: { slug: true, title: true } });
  const bySlug = new Map(pages.map((page) => [page.slug, page.title]));
  const builtins: Rubric[] = ENTRY_TYPES.map((info) => {
    const slug = sectionEntrySlug(info.type);
    const title = bySlug.get(slug) ?? info.label;
    return { slug, title, type: info.type, names: [slug, title, info.section, info.label] };
  });
  const custom: Rubric[] = pages.filter((page) => !builtinSectionOf(page.slug)).map((page) => ({ slug: page.slug, title: page.title, type: null, names: [page.slug, page.title] }));
  return [...builtins, ...custom];
}

/** Une page, publiée ou non, pour la modifier. */
export async function getEntryForEdit(type: EntryTypeName, slug: string) {
  return prisma.entry.findFirst({
    where: { type, slug, hidden: false },
    select: { id: true, slug: true, title: true, type: true, currentRevision: { select: { ...REVISION_SELECT, id: true } } },
  });
}

/**
 * Recherche plein texte dans les versions courantes (colonne searchVector, configuration french_unaccent). La page
 * dont le titre est le mot cherché passe en tête (« blocage » → la compétence Blocage), puis celles dont le titre
 * commence par ce mot, puis le reste par pertinence. `type` limite la recherche à une rubrique.
 */
export async function searchEntries(q: string, limit = 30, type: EntryTypeName | null = null) {
  if (q.trim().length < 2) return [];
  const words = q.trim();
  // `redirect` : une page-renvoi reste dans les résultats (pour la retrouver et la modifier), avec la page visée
  return prisma.$queryRaw<{ slug: string; title: string; type: EntryTypeName; headline: string; redirect: string | null }[]>`
    WITH query AS (SELECT websearch_to_tsquery('french_unaccent', ${q}) AS tsq)
    SELECT e."slug", e."title", e."type"::text AS "type", r."fields"->>'redirect' AS "redirect",
      ts_headline('french_unaccent', regexp_replace(regexp_replace(r."officialText" || ' ' || r."translation" || ' ' || r."body", ${INLINE_BBCODE_TAG_PATTERN}, '', 'gi'), ${BBCODE_TAG_PATTERN}, ' ', 'g'), query.tsq, ${HEADLINE_OPTIONS}) AS headline
    FROM "Entry" AS e
    JOIN "Revision" AS r ON r."id" = e."currentRevisionId"
    CROSS JOIN query
    WHERE e."hidden" = false AND r."searchVector" @@ query.tsq
      AND (${type}::text IS NULL OR e."type"::text = ${type}::text)
    ORDER BY
      CASE
        WHEN unaccent(lower(e."title")) = unaccent(lower(${words})) THEN 0
        WHEN unaccent(lower(e."title")) LIKE unaccent(lower(${words})) || '%' THEN 1
        ELSE 2
      END,
      ts_rank(r."searchVector", query.tsq) DESC, e."title" ASC
    LIMIT ${limit}`;
}

/**
 * Adresse de la page de chaque nom cité dans un champ (compétences d'un joueur, ligues et règles spéciales d'une
 * équipe…), clé = le nom tel qu'il est écrit. Un nom sans page n'est pas dans le résultat.
 */
export async function linksForNames(names: string[]): Promise<Map<string, string>> {
  const unique = [...new Set(names)];
  const candidates = new Map(unique.map((name) => [name, linkSlugCandidates(name)]));
  const slugs = [...new Set([...candidates.values()].flat())];
  if (slugs.length === 0) return new Map();
  const entries = await prisma.entry.findMany({ where: { slug: { in: slugs }, ...PUBLISHED }, select: { slug: true, type: true } });
  const paths = new Map(entries.map((entry) => [entry.slug, entryPath(entry.type as EntryTypeName, entry.slug)]));
  const links = new Map<string, string>();
  for (const [name, list] of candidates) {
    const found = list.find((slug) => paths.has(slug));
    if (found) links.set(name, paths.get(found)!);
  }
  return links;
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
  // Ordre du livre (sortKey), puis alphabétique à la française : « Élus du Chaos » avec les E, pas après « Vampires »
  const collator = new Intl.Collator("fr", { sensitivity: "base", numeric: true });
  return entries
    .map((entry) => ({
      slug: entry.slug,
      title: entry.title,
      type: entry.type as EntryTypeName,
      sortKey: entry.sortKey,
      parentSlug: entry.parent?.slug ?? null,
      fields: (entry.currentRevision?.fields ?? {}) as Record<string, unknown>,
    }))
    .sort((a, b) => (a.sortKey ?? Number.MAX_SAFE_INTEGER) - (b.sortKey ?? Number.MAX_SAFE_INTEGER) || collator.compare(a.title, b.title));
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

const PREVIEW_SELECT = { slug: true, title: true, type: true, currentRevision: { select: { fields: true, officialText: true, translation: true, body: true, sourceKind: true } } } as const;

/** Texte montré dans l'aperçu : la traduction (affichée en premier sur la page), sinon le texte officiel, sinon les notes. */
function previewText(revision: { officialText: string; translation: string; body: string; sourceKind: string } | null) {
  const text = revision?.translation || revision?.officialText || revision?.body || "";
  const gwText = Boolean(revision && !revision.translation && revision.officialText && (revision.sourceKind === "GW_BOOK" || revision.sourceKind === "GW_FAQ"));
  return { text, gwText };
}

/**
 * Page publiée pour sa petite carte (aperçu au survol d'un lien), ou null. Une page-renvoi (carte 232) garde son titre
 * et ses champs (« Résultat du dé ») ; son texte est le paragraphe visé de l'autre page (sinon le sien, sinon tout le
 * texte visé), et la carte mène à ce paragraphe.
 */
export async function getPreviewEntry(slug: string) {
  const entry = await prisma.entry.findFirst({ where: { slug, ...PUBLISHED }, select: PREVIEW_SELECT });
  if (!entry) return null;
  const revision = entry.currentRevision;
  const fields = (revision?.fields ?? {}) as Record<string, string | number | boolean | string[]>;
  const own = previewText(revision);
  const base = { slug: entry.slug, title: entry.title, type: entry.type as EntryTypeName, fields, ...own };
  const redirect = parseRedirect(fields.redirect);
  if (!redirect) return base;
  const target = await prisma.entry.findFirst({ where: { slug: redirect.slug, ...PUBLISHED }, select: PREVIEW_SELECT });
  if (!target) return base;
  const path = `${viewPath(target.type as EntryTypeName, target.slug)}${redirect.anchor ? `#${redirect.anchor}` : ""}`;
  const targetText = previewText(target.currentRevision);
  const section = redirect.anchor ? sectionText(targetText.text, redirect.anchor) : "";
  if (section) return { ...base, path, within: target.title, text: section, gwText: targetText.gwText };
  if (own.text) return { ...base, path, within: target.title };
  return { ...base, path, within: target.title, text: targetText.text, gwText: targetText.gwText };
}

/**
 * Réglages de chaque rubrique (carte 230) : lus dans sa page `SECTION` (adresse `rubrique-<rubrique>`), avec les
 * valeurs du code par défaut (nom de lib/entryTypes.ts, groupe de lib/sectionGroups.ts, image de lib/sectionImages.ts).
 */
export async function getSectionSettings(): Promise<SectionSettings[]> {
  const pages = await prisma.entry.findMany({
    where: { type: "SECTION", ...PUBLISHED },
    select: { slug: true, currentRevision: { select: { title: true, body: true, fields: true } } },
  });
  const bySlug = new Map(pages.map((page) => [page.slug, page.currentRevision]));
  let order = 0;
  return SECTION_GROUPS.flatMap((group) =>
    group.types.map((type) => {
      order += 10;
      const page = bySlug.get(sectionEntrySlug(type));
      const fields = (page?.fields ?? {}) as Record<string, unknown>;
      const fallbackImage = SECTION_IMAGES[type];
      const text = (key: string) => (typeof fields[key] === "string" && (fields[key] as string).trim() ? (fields[key] as string).trim() : null);
      return {
        type,
        name: page?.title?.trim() || typeInfo(type).label,
        group: text("group") ?? group.label,
        homeOrder: typeof fields.homeOrder === "number" ? fields.homeOrder : order,
        homeHidden: page ? fields.homeHidden === true : type === "KEYWORD",
        image: page ? text("image") : (fallbackImage?.src ?? null),
        imageSource: page ? text("imageSource") : (fallbackImage?.source ?? null),
        intro: page?.body ?? "",
        subgroups: Array.isArray(fields.subgroups) ? fields.subgroups.map(String) : [],
      };
    })
  );
}

/** Début du texte de plusieurs pages (compétences d'un joueur…), en texte simple, par adresse. */
export async function getExcerpts(slugs: string[], gwHidden = false): Promise<Map<string, string>> {
  if (slugs.length === 0) return new Map();
  const entries = await prisma.entry.findMany({
    where: { slug: { in: [...new Set(slugs)] }, ...PUBLISHED },
    select: { slug: true, currentRevision: { select: { officialText: true, translation: true, body: true, sourceKind: true } } },
  });
  const excerpts = new Map<string, string>();
  for (const entry of entries) {
    const revision = entry.currentRevision;
    if (!revision) continue;
    const gwText = !revision.translation && revision.officialText && (revision.sourceKind === "GW_BOOK" || revision.sourceKind === "GW_FAQ");
    if (gwHidden && gwText) continue;
    const excerpt = plainExcerpt(revision.translation || revision.officialText || revision.body, 220);
    if (excerpt) excerpts.set(entry.slug, excerpt);
  }
  return excerpts;
}

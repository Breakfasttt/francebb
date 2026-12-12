/**
 * Page d'une rubrique (cartes 229, 230 et 232). Une rubrique est une page : son texte (texte officiel, notes) se lit
 * en tête, avec son sommaire, puis ses sous-rubriques, puis la liste de ses pages en tableau, comme les pages de liste
 * des wikis. Colonnes adaptées quand toutes les pages sont de la même sorte (catégorie d'une compétence,
 * caractéristiques et coût d'un joueur…). Ordre du livre, puis par nom. Sur téléphone (sous 1024 px), chaque ligne
 * passe sur deux niveaux : le nom et le coût, puis les autres colonnes en ligne. Joueurs, équipes et Star Players se
 * filtrent (équipe, catégorie, ligue), filtres écrits dans l'adresse.
 *
 * Rubrique d'origine (une par sorte de page) : /<rubrique>, réglée par sa page `rubrique-<rubrique>`. Rubrique créée
 * par un membre : /rubriques/<adresse>.
 */
import Link from "next/link";
import { PageHeader, SiteLayout } from "@bbfrance/app-shell";
import { Button, EmptyState } from "@bbfrance/ui";
import { Fragment, Suspense, type ReactNode } from "react";
import { SKILL_CATEGORIES, entryPath, linkSlugCandidates, slugify, viewPath, type EntryTypeInfo, type EntryTypeName } from "@/lib/entryTypes";
import { getEntryPage, getRubrics, getSectionSettings, getWikiIndex, isGwContentHidden, type IndexEntry } from "@/lib/entries";
import { groupBySubgroups, rubricContents, rubricsOf, type Rubric } from "@/lib/sections";
import { extractHeadings } from "@/lib/wikiText";
import { getWikiMember } from "@/lib/session";
import WikiText from "./WikiText";
import WikiAside from "./WikiAside";
import Breadcrumb from "./Breadcrumb";
import ListFilters, { type ListFilter } from "./ListFilters";
import OfficialText, { isGw } from "./OfficialText";
import SourceLine from "./SourceLine";
import MobileTocBar from "./MobileTocBar";
import RubricLine from "./RubricLine";
import { SideToc, shouldShowToc, type TocItem } from "./TableOfContents";
import { isAnyTeamValue, playsForMatches } from "@/lib/playsFor";

type Query = Record<string, string | string[] | undefined>;

/**
 * Une colonne : `block` (liste de noms) prend sa propre ligne sur téléphone, les autres se suivent sur une seule ligne ;
 * `sort` rend la colonne triable sur ordinateur (clic sur l'en-tête).
 */
type Column = {
  label: string;
  title?: string;
  align?: "center" | "right";
  block?: boolean;
  sort?: (entry: IndexEntry) => number | string;
  value: (entry: IndexEntry, index: IndexEntry[]) => ReactNode;
};

/** Valeur triable d'une caractéristique (« 3+ » → 3, « - » en dernier). */
const statSort = (key: string) => (entry: IndexEntry) => {
  const n = Number.parseInt(String(entry.fields[key] ?? ""), 10);
  return Number.isNaN(n) ? Number.MAX_SAFE_INTEGER : n;
};
const numberSort = (key: string) => (entry: IndexEntry) => (typeof entry.fields[key] === "number" ? (entry.fields[key] as number) : Number.parseInt(String(entry.fields[key] ?? ""), 10) || Number.MAX_SAFE_INTEGER);

/** Liste de noms (ligues, règles spéciales…) : chaque nom qui a sa page devient un lien, avec son aperçu. */
const linkedList = (key: string) => (entry: IndexEntry, all: IndexEntry[]) => {
  const values = entry.fields[key];
  if (!Array.isArray(values)) return "";
  return values.map(String).map((name, i) => {
    const target = all.find((item) => linkSlugCandidates(name).includes(item.slug));
    return (
      <Fragment key={name}>
        {i > 0 && ", "}
        {target ? <Link href={entryPath(target.type, target.slug)} data-wiki-slug={target.slug} className="text-bb-text underline decoration-bb-border underline-offset-4 hover:text-bb-accent-text">{name}</Link> : name}
      </Fragment>
    );
  });
};

/** Nombre de fiches d'un type qui portent ce mot-clé. */
const keywordCount = (type: EntryTypeName) => (entry: IndexEntry, all: IndexEntry[]) =>
  String(all.filter((item) => item.type === type && Array.isArray(item.fields.keywords) && (item.fields.keywords as unknown[]).some((k) => typeof k === "string" && slugify(k) === entry.slug)).length);

const text = (key: string) => (entry: IndexEntry) => (entry.fields[key] === undefined ? "" : Array.isArray(entry.fields[key]) ? (entry.fields[key] as string[]).join(", ") : String(entry.fields[key]));
const cost = (entry: IndexEntry) => (typeof entry.fields.cost === "number" ? `${entry.fields.cost.toLocaleString("fr-FR")} po` : "");
const flag = (key: string) => (entry: IndexEntry) => (entry.fields[key] === true ? "Oui" : entry.fields[key] === false ? "Non" : "");
const stats: Column[] = [
  { label: "M", title: "Mouvement", align: "center", value: text("ma"), sort: statSort("ma") },
  { label: "F", title: "Force", align: "center", value: text("st"), sort: statSort("st") },
  { label: "AG", title: "Agilité", align: "center", value: text("ag"), sort: statSort("ag") },
  { label: "CP", title: "Capacité de Passe", align: "center", value: text("pa"), sort: statSort("pa") },
  { label: "AR", title: "Armure", align: "center", value: text("av"), sort: statSort("av") },
];
const STAT_LABELS = new Set(stats.map((column) => column.label));

/** Une colonne vide pour cette ligne ne s'affiche pas dans la version téléphone. */
function isEmptyValue(value: ReactNode): boolean {
  return value === "" || value === null || value === undefined || (Array.isArray(value) && value.length === 0);
}

const COLUMNS: Partial<Record<EntryTypeName, Column[]>> = {
  SKILL: [{ label: "Catégorie", value: text("category") }, { label: "Élite", value: flag("elite") }],
  TEAM: [{ label: "Catégorie", align: "center", value: text("tier"), sort: numberSort("tier") }, { label: "Relance", align: "right", value: (e) => (typeof e.fields.rerollCost === "number" ? `${e.fields.rerollCost.toLocaleString("fr-FR")} po` : ""), sort: numberSort("rerollCost") }, { label: "Apothicaire", value: flag("apothecary") }, { label: "Ligues", block: true, value: linkedList("leagues") }, { label: "Règles spéciales", block: true, value: linkedList("specialRules") }],
  POSITIONAL: [{ label: "Équipe", value: (e, all) => all.find((t) => t.slug === e.parentSlug)?.title ?? "" }, { label: "Nb", value: text("qty") }, ...stats, { label: "Coût", align: "right", value: cost, sort: numberSort("cost") }],
  STAR_PLAYER: [...stats, { label: "Coût", align: "right", value: cost, sort: numberSort("cost") }, { label: "Joue pour", block: true, value: linkedList("playsFor") }, { label: "Méga-star", value: (e) => (e.fields.megaStar === true ? "Oui" : "") }],
  KEYWORD: [{ label: "Sorte", value: text("keywordKind") }, { label: "Joueurs", align: "right", value: keywordCount("POSITIONAL") }, { label: "Star Players", align: "right", value: keywordCount("STAR_PLAYER") }],
  NAF: [{ label: "Type", value: text("nafKind") }, { label: "Section", value: text("nafSection") }, { label: "Pages du livre", value: text("bookPages") }],
  INDUCEMENT: [{ label: "Nombre", value: text("max") }, { label: "Coût", align: "right", value: cost, sort: numberSort("cost") }],
  PRAYER: [{ label: "Dé", align: "center", value: text("roll") }],
  WEATHER: [{ label: "Dés", align: "center", value: text("roll") }],
  KICKOFF: [{ label: "Dés", align: "center", value: text("roll") }],
  FAQ: [{ label: "Type", value: text("faqKind") }, { label: "Statut", value: text("faqStatus") }, { label: "Pages du livre", value: text("bookPages") }],
};

const listOf = (entry: IndexEntry, key: string) => (Array.isArray(entry.fields[key]) ? (entry.fields[key] as unknown[]).map(String) : []);
const sortedUnique = (values: string[]) => [...new Set(values)].sort((a, b) => a.localeCompare(b, "fr"));
const one = (value: string | string[] | undefined) => (typeof value === "string" ? value : "");

/** Filtres d'une rubrique : leur paramètre d'adresse, leurs choix et le test d'une page. */
function filtersFor(type: EntryTypeName, entries: IndexEntry[], index: IndexEntry[]): (ListFilter & { test: (entry: IndexEntry, value: string) => boolean })[] {
  if (type === "STAR_PLAYER") {
    // « Toute équipe » et « Toute équipe sauf … » ne sont pas des choix : ces Star Players apparaissent pour chaque ligue
    const leagues = sortedUnique(entries.flatMap((entry) => listOf(entry, "playsFor")).filter((value) => !isAnyTeamValue(value)));
    return [{ param: "ligue", label: "Joue pour", options: leagues.map((value) => ({ value, label: value })), test: (entry, value) => playsForMatches(listOf(entry, "playsFor"), value) }];
  }
  if (type === "TEAM") {
    const tiers = sortedUnique(entries.map((entry) => String(entry.fields.tier ?? "")).filter(Boolean));
    const leagues = sortedUnique(entries.flatMap((entry) => listOf(entry, "leagues")));
    return [
      { param: "categorie", label: "Catégorie (Jeu Égal)", options: tiers.map((value) => ({ value, label: `Catégorie ${value}` })), test: (entry, value) => String(entry.fields.tier ?? "") === value },
      { param: "ligue", label: "Ligue", options: leagues.map((value) => ({ value, label: value })), test: (entry, value) => listOf(entry, "leagues").includes(value) },
    ];
  }
  if (type === "POSITIONAL") {
    const teams = index.filter((entry) => entry.type === "TEAM");
    return [{ param: "equipe", label: "Équipe", options: teams.map((team) => ({ value: team.slug, label: team.title })), test: (entry, value) => entry.parentSlug === value }];
  }
  return [];
}

const STAT_LEGEND = "M Mouvement · F Force · AG Agilité · CP Capacité de Passe · AR Armure";

/** Nom simplifié pour le filtre par nom : sans accents ni majuscules. */
const plain = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const sortId = (label: string) => slugify(label);

/** Titre et page de chaque catégorie de compétences (« Compétences de Force » : /regles/competences-de-force). */
const SKILL_CATEGORY_TITLES: Record<string, string> = { Générale: "Générales", Agilité: "d'Agilité", Force: "de Force", Passe: "de Passe", Mutation: "de Mutation", Scélérate: "Scélérates" };
const SKILL_CATEGORY_PAGES: Record<string, string> = { Générale: "competences-generales", Agilité: "competences-d-agilite", Force: "competences-de-force", Passe: "competences-de-passe", Mutation: "competences-de-mutation", Scélérate: "competences-scelerates" };

const alignClass = (align?: "center" | "right") => (align === "center" ? "text-center" : align === "right" ? "text-right" : "text-left");

/** Titre d'une rubrique : celui de sa page, sinon le nom par défaut de la sorte de pages. */
export async function rubricTitle(slug: string, builtin: EntryTypeInfo | null): Promise<string> {
  const rubric = (await getRubrics()).find((item) => item.slug === slug);
  return rubric?.title ?? builtin?.label ?? "Rubrique";
}

/**
 * `slug` : adresse de la page de la rubrique ; `builtin` : la sorte de pages qu'elle range d'office (null pour une
 * rubrique créée par un membre) ; `basePath` : son adresse, pour les liens de tri.
 */
export default async function RubricView({ slug, builtin, basePath, query }: { slug: string; builtin: EntryTypeInfo | null; basePath: string; query: Query }) {
  const [index, member, sections, rubrics, page, gwHidden] = await Promise.all([getWikiIndex(), getWikiMember(), getSectionSettings(), getRubrics(), getEntryPage("SECTION", slug), isGwContentHidden()]);
  const rubric: Rubric = rubrics.find((item) => item.slug === slug) ?? { slug, title: builtin?.label ?? slug, type: builtin?.type ?? null, names: [slug] };
  const { subRubrics, pages: allEntries } = rubricContents(rubric, index);
  // Colonnes et filtres d'une sorte de pages, quand toutes les pages listées en sont
  const kinds = [...new Set(allEntries.map((entry) => entry.type))];
  const listType: EntryTypeName | null = kinds.length === 1 ? kinds[0] : null;
  const filters = listType ? filtersFor(listType, allEntries, index) : [];
  const name = plain(one(query.nom).trim()).slice(0, 60);
  // Liste des joueurs d'une seule équipe : la colonne « Équipe » répéterait le filtre sur chaque ligne
  const columns = ((listType && COLUMNS[listType]) || []).filter((column) => !(column.label === "Équipe" && one(query.equipe)));
  const sortColumn = columns.find((column) => column.sort && sortId(column.label) === one(query.tri));
  const descending = one(query.ordre) === "desc";
  const entries = allEntries.filter((entry) => (!name || plain(entry.title).includes(name)) && filters.every((filter) => !one(query[filter.param]) || filter.test(entry, one(query[filter.param]))));
  if (sortColumn?.sort) {
    const key = sortColumn.sort;
    const collator = new Intl.Collator("fr", { numeric: true });
    entries.sort((a, b) => {
      const [x, y] = [key(a), key(b)];
      const order = typeof x === "number" && typeof y === "number" ? x - y : collator.compare(String(x), String(y));
      return (descending ? -order : order) || collator.compare(a.title, b.title);
    });
  }
  /** Adresse de la liste triée par cette colonne (un second clic inverse l'ordre). */
  const sortHref = (column: Column) => {
    const next = new URLSearchParams();
    for (const [key, value] of Object.entries(query)) if (typeof value === "string" && key !== "tri" && key !== "ordre") next.set(key, value);
    next.set("tri", sortId(column.label));
    if (sortColumn === column && !descending) next.set("ordre", "desc");
    return `${basePath}?${next.toString()}`;
  };
  const hasStats = columns.some((column) => STAT_LABELS.has(column.label));
  // Sous-groupes réglés dans la page de la rubrique ; une liste filtrée ou triée reste d'un seul tenant
  const settings = builtin ? sections.find((section) => section.type === builtin.type) : undefined;
  const revision = page?.currentRevision ?? null;
  const pageFields = (revision?.fields ?? {}) as Record<string, unknown>;
  const subgroups = settings?.subgroups ?? (Array.isArray(pageFields.subgroups) ? pageFields.subgroups.map(String) : []);
  const narrowed = Boolean(name || sortColumn || filters.some((filter) => one(query[filter.param])));
  // Compétences : un tableau par catégorie (dans l'ordre du livre), titre menant à la page de la catégorie, sauf si la
  // rubrique a ses propres sous-groupes ou si la liste est filtrée ou triée
  const bySkillCategory = listType === "SKILL" && !narrowed && subgroups.length === 0;
  const groups: { title: string; href?: string; items: IndexEntry[] }[] = bySkillCategory
    ? [...SKILL_CATEGORIES.map((category) => ({
        title: `Compétences ${SKILL_CATEGORY_TITLES[category] ?? category}`,
        href: SKILL_CATEGORY_PAGES[category] ? entryPath("RULE", SKILL_CATEGORY_PAGES[category]) : undefined,
        items: entries.filter((entry) => entry.fields.category === category),
      })), { title: "Autres compétences", href: undefined, items: entries.filter((entry) => !SKILL_CATEGORIES.includes(String(entry.fields.category))) }].filter((group) => group.items.length > 0)
    : groupBySubgroups(narrowed ? [] : subgroups, entries);
  // La colonne « Catégorie » répéterait le titre de chaque tableau
  if (bySkillCategory) columns.splice(0, columns.length, ...columns.filter((column) => column.label !== "Catégorie"));

  // Texte de la rubrique : texte officiel (avec sa source) et notes, comme une page
  const officialShown = Boolean(revision?.officialText) && !(gwHidden && isGw(revision!.sourceKind));
  // Sommaire : intertitres du texte officiel, ou des notes pour une rubrique sans texte officiel (page d'aide)
  const headings = revision ? extractHeadings(officialShown ? revision.translation || revision.officialText : revision.officialText ? "" : revision.body) : [];
  const pagePath = `/rubriques/${slug}`;
  const newHref = `/nouvelle-page${builtin ? `?type=${builtin.type}` : `?rubrique=${encodeURIComponent(rubric.title)}`}`;
  const toc: TocItem[] = [...headings];
  if (subRubrics.length) toc.push({ id: "sous-rubriques", label: "Sous-rubriques" });
  if (allEntries.length && toc.length) toc.push({ id: "pages", label: "Pages" });
  const showToc = headings.length > 0 && shouldShowToc(toc);
  const parents = page ? rubricsOf({ slug, title: rubric.title, type: "SECTION", fields: pageFields }, rubrics) : [];
  const total = allEntries.length + subRubrics.length;

  const intro = (
    <div className="flex flex-col gap-3">
      {revision?.officialText && <SourceLine kind={revision.sourceKind} reference={revision.sourceRef} />}
      {revision?.officialText && <OfficialText revision={revision} gwHidden={gwHidden} />}
      {revision?.body ? <WikiText text={revision.body} /> : !revision?.officialText && builtin && <p className="text-bb-text-muted">{builtin.description}</p>}
      <p className="flex flex-wrap gap-x-4 text-sm">
        <Link href={member ? `${pagePath}/modifier` : `/connexion?callbackUrl=${encodeURIComponent(`${pagePath}/modifier`)}`} className="inline-flex min-h-11 items-center text-bb-text underline decoration-bb-border underline-offset-4 hover:text-bb-accent-text">Modifier la rubrique</Link>
        {page && <Link href={`${pagePath}/historique`} className="inline-flex min-h-11 items-center text-bb-text-muted underline decoration-bb-border underline-offset-4 hover:text-bb-accent-text">Historique de la rubrique</Link>}
      </p>
    </div>
  );

  const list = (
    <>
      {subRubrics.length > 0 && (
        <section id="sous-rubriques" aria-labelledby="sous-rubriques-titre" className="flex scroll-mt-20 flex-col gap-3">
          <h2 id="sous-rubriques-titre" className="border-b border-bb-border pb-1 font-bb-heading text-lg text-bb-text">Sous-rubriques</h2>
          <ul className="grid gap-x-6 gap-y-1 sm:grid-cols-2 xl:grid-cols-3">
            {subRubrics.map((item) => (
              <li key={item.slug} className="py-1.5 leading-6">
                <Link href={viewPath("SECTION", item.slug)} data-wiki-slug={item.slug} className="text-bb-text underline decoration-bb-border underline-offset-4 hover:text-bb-accent-text">{item.title}</Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      {allEntries.length > 8 && (
        <Suspense>
          <ListFilters
            filters={filters.map(({ param, label, options }) => ({ param, label, options }))}
            sorts={columns.filter((column) => column.sort).map((column) => ({ value: sortId(column.label), label: column.title ?? column.label }))}
            namePlaceholder={`ex. ${allEntries[0]?.title ?? ""}`}
            shown={entries.length}
            total={allEntries.length}
          />
        </Suspense>
      )}
      {hasStats && entries.length > 0 && <p className="text-xs text-pretty text-bb-text-muted lg:hidden">{STAT_LEGEND}</p>}
      {total === 0 && !revision?.officialText && !revision?.body ? (
        <EmptyState title="Pas encore de page dans cette rubrique">Range une page ici avec son champ « Rubriques », ou crée-en une.</EmptyState>
      ) : allEntries.length > 0 && entries.length === 0 ? (
        <EmptyState title="Aucune page avec ces filtres">Change un filtre ou affiche tout.</EmptyState>
      ) : entries.length > 0 && (
        <div id="pages" className="flex scroll-mt-20 flex-col gap-8">
          {groups.map((group) => (
          <section key={group.title || "liste"} aria-label={group.title || undefined} className="flex flex-col gap-3">
          {group.title && (
            <h2 className="flex flex-wrap items-baseline gap-x-3 border-b border-bb-border pb-1 font-bb-heading text-lg text-bb-text">
              <span className="flex-1">{group.title}</span>
              <span className="font-bb-sans text-sm font-normal normal-case tracking-normal text-bb-text-muted tabular-nums">{group.items.length}</span>
              {"href" in group && group.href && <Link href={group.href} className="font-bb-sans text-sm font-normal normal-case tracking-normal text-bb-text underline decoration-bb-border underline-offset-4 hover:text-bb-accent-text">La catégorie</Link>}
            </h2>
          )}
          <ul className="flex flex-col divide-y divide-bb-border border-y border-bb-border lg:hidden">
            {group.items.map((entry) => {
              // Seul le coût se lit sans étiquette à droite du nom ; une relance ou un nombre garde son libellé
              const side = columns.find((column) => column.label === "Coût");
              const rest = columns.filter((column) => column !== side);
              const statColumns = rest.filter((column) => STAT_LABELS.has(column.label));
              const inlineColumns = rest.filter((column) => !STAT_LABELS.has(column.label) && !column.block);
              const blockColumns = rest.filter((column) => column.block);
              const inlineValues = inlineColumns.map((column) => ({ column, value: column.value(entry, index) })).filter(({ value }) => !isEmptyValue(value));
              const sideValue = side?.value(entry, index);
              return (
                <li key={entry.slug} className="flex flex-col gap-1 py-2.5">
                  <div className="flex items-baseline gap-3">
                    <Link href={entryPath(entry.type, entry.slug)} data-wiki-slug={entry.slug} className="flex-1 font-semibold text-bb-text hover:text-bb-accent-text">{entry.title}</Link>
                    {side && !isEmptyValue(sideValue) && <span className="shrink-0 text-sm tabular-nums text-bb-text">{sideValue}</span>}
                  </div>
                  {statColumns.length > 0 && (
                    <p className="flex flex-wrap gap-x-3 text-sm tabular-nums text-bb-text">
                      {statColumns.map((column) => (
                        <span key={column.label}><abbr title={column.title} className="text-xs text-bb-text-muted no-underline">{column.label}</abbr> {column.value(entry, index)}</span>
                      ))}
                    </p>
                  )}
                  {inlineValues.length > 0 && (
                    <p className="flex flex-wrap gap-x-3 text-sm leading-6 text-bb-text">
                      {inlineValues.map(({ column, value }) => (
                        <span key={column.label}><span className="text-bb-text-muted">{column.label}</span> {value}</span>
                      ))}
                    </p>
                  )}
                  {blockColumns.map((column) => {
                    const value = column.value(entry, index);
                    if (isEmptyValue(value)) return null;
                    return (
                      <p key={column.label} className="text-sm leading-6 text-pretty text-bb-text">
                        <span className="text-bb-text-muted">{column.label} : </span>
                        {value}
                      </p>
                    );
                  })}
                </li>
              );
            })}
          </ul>
          <div className="overflow-x-auto rounded-bb-md border border-bb-border max-lg:hidden">
            <table className="w-full border-collapse text-sm tabular-nums">
              <thead className="bg-bb-surface-2 font-bb-heading text-xs text-bb-text-muted">
                <tr>
                  <th scope="col" className="px-3 py-2 text-left">Nom</th>
                  {columns.map((column) => {
                    const label = column.title ? <abbr title={column.title} className="no-underline">{column.label}</abbr> : column.label;
                    const active = sortColumn === column;
                    return (
                      <th key={column.label} scope="col" aria-sort={active ? (descending ? "descending" : "ascending") : undefined} className={`px-3 py-2 ${alignClass(column.align)}`}>
                        {column.sort ? (
                          <Link href={sortHref(column)} scroll={false} className={`inline-flex min-h-8 items-center gap-1 no-underline hover:text-bb-text ${active ? "text-bb-text" : ""}`}>
                            {label}
                            <span aria-hidden="true" className="text-[0.8125rem]">{active ? (descending ? "↓" : "↑") : "↕"}</span>
                            <span className="sr-only">{active ? (descending ? " (tri décroissant)" : " (tri croissant)") : " (trier)"}</span>
                          </Link>
                        ) : (
                          label
                        )}
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {group.items.map((entry) => (
                  <tr key={entry.slug} className="border-t border-bb-border hover:bg-bb-surface-2">
                    <th scope="row" className="px-3 py-2 text-left font-semibold">
                      <Link href={entryPath(entry.type, entry.slug)} data-wiki-slug={entry.slug} className="inline-flex min-h-7 items-center text-bb-text hover:text-bb-accent-text">{entry.title}</Link>
                    </th>
                    {columns.map((column) => (
                      <td key={column.label} className={`px-3 py-2 text-bb-text ${alignClass(column.align)} ${column.align === "right" ? "whitespace-nowrap" : ""}`}>{isEmptyValue(column.value(entry, index)) ? <span className="text-bb-text-muted">—</span> : column.value(entry, index)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </section>
          ))}
        </div>
      )}
    </>
  );

  return (
    <>
      <Breadcrumb items={[{ label: "Règles", href: "/" }]} />
      <SiteLayout
        header={<PageHeader title={rubric.title} subtitle={total ? `${total} page${total > 1 ? "s" : ""}` : undefined} backHref={null} className="px-0 lg:px-0 lg:pt-2 xl:px-0" />}
        aside={
          <WikiAside
            active={builtin?.type}
            action={
              <Button asChild variant="secondary" size="tap">
                <Link href={member ? newHref : `/connexion?callbackUrl=${encodeURIComponent(newHref)}`}>Créer une page</Link>
              </Button>
            }
          />
        }
      >
        {showToc ? (
          <div className="flex flex-col gap-6 lg:grid lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start lg:gap-10">
            <div className="lg:order-2 lg:self-stretch"><SideToc items={toc} /></div>
            <article className="flex min-w-0 flex-col gap-7 lg:order-1">
              <MobileTocBar items={toc} />
              {intro}
              {list}
              <RubricLine rubrics={parents} />
            </article>
          </div>
        ) : (
          <>
            {intro}
            {list}
            <RubricLine rubrics={parents} />
          </>
        )}
      </SiteLayout>
    </>
  );
}

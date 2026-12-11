/**
 * Listes construites toutes seules sur une page (carte 229) : les fiches dont un champ cite cette page. La page d'une
 * compétence liste les joueurs et Star Players qui l'ont au départ, celle d'une règle spéciale les équipes qui l'ont,
 * celle d'une ligue ses équipes et ses Star Players. Toujours à jour : rien n'est recopié dans le texte.
 * Ce fichier n'importe que entryTypes.ts, pour être testé seul (tests/unit/reverseLinks.test.mjs).
 */
import { accessCategories, linkSlugCandidates, type EntryTypeName } from "./entryTypes";

export interface IndexItem {
  slug: string;
  title: string;
  type: EntryTypeName;
  parentSlug: string | null;
  fields: Record<string, unknown>;
}

export interface ReverseGroup {
  id: string;
  title: string;
  items: { slug: string; type: EntryTypeName; title: string; detail?: string }[];
}

/** Champs dont les éléments nomment d'autres pages, et le titre de la liste qu'ils donnent. */
const FIELD_GROUPS: { type: EntryTypeName; key: string; title: string }[] = [
  { type: "TEAM", key: "leagues", title: "Équipes de cette ligue" },
  { type: "TEAM", key: "specialRules", title: "Équipes qui ont cette règle" },
  { type: "POSITIONAL", key: "skills", title: "Joueurs qui l'ont au départ" },
  { type: "STAR_PLAYER", key: "skills", title: "Star Players qui l'ont" },
  { type: "STAR_PLAYER", key: "playsFor", title: "Star Players qui y jouent" },
  { type: "POSITIONAL", key: "keywords", title: "Joueurs avec ce mot-clé" },
  { type: "STAR_PLAYER", key: "keywords", title: "Star Players avec ce mot-clé" },
];

export function reverseGroups(slug: string, index: IndexItem[]): ReverseGroup[] {
  const titles = new Map(index.map((item) => [item.slug, item.title]));
  const groups: ReverseGroup[] = [];
  for (const group of FIELD_GROUPS) {
    const items = index
      .filter((item) => item.type === group.type && item.slug !== slug)
      .filter((item) => {
        const values = item.fields[group.key];
        return Array.isArray(values) && values.some((value) => typeof value === "string" && linkSlugCandidates(value).includes(slug));
      })
      .map((item) => ({ slug: item.slug, type: item.type, title: item.title, detail: item.parentSlug ? titles.get(item.parentSlug) : undefined }))
      .sort((a, b) => (a.detail ?? "").localeCompare(b.detail ?? "", "fr") || a.title.localeCompare(b.title, "fr"));
    if (items.length) groups.push({ id: `liste-${group.type.toLowerCase()}-${group.key.toLowerCase()}`, title: `${group.title} (${items.length})`, items });
  }
  // Page d'une catégorie de compétences : les joueurs qui y ont accès, en Principal puis en Secondaire
  for (const [key, title] of [["primary", "Joueurs qui y ont accès en Principal"], ["secondary", "Joueurs qui y ont accès en Secondaire"]] as const) {
    const items = index
      .filter((item) => item.type === "POSITIONAL" && typeof item.fields[key] === "string")
      .filter((item) => accessCategories(item.fields[key] as string).some((access) => access.page?.slug === slug))
      .map((item) => ({ slug: item.slug, type: item.type, title: item.title, detail: item.parentSlug ? titles.get(item.parentSlug) : undefined }))
      .sort((a, b) => (a.detail ?? "").localeCompare(b.detail ?? "", "fr") || a.title.localeCompare(b.title, "fr"));
    if (items.length) groups.push({ id: `liste-acces-${key}`, title: `${title} (${items.length})`, items });
  }
  return groups;
}

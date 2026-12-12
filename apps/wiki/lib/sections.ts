/**
 * Réglages d'une rubrique (carte 230), lus dans sa page `SECTION` : nom, groupe et place sur l'accueil, image,
 * introduction, sous-groupes. Sans page (ou champ vide), la valeur par défaut écrite dans le code s'applique.
 * Ce fichier n'importe que des fichiers testables, pour être testé seul (tests/unit/sections.test.mjs).
 */
import type { EntryTypeName } from "./entryTypes";

export type SectionSettings = {
  type: EntryTypeName;
  name: string;
  group: string;
  homeOrder: number;
  homeHidden: boolean;
  image: string | null;
  imageSource: string | null;
  intro: string;
  subgroups: string[];
};

/** Un sous-groupe d'une liste : son titre et ses pages, dans l'ordre écrit. */
export type Subgroup<T> = { title: string; items: T[] };

const plain = (value: string) => value.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

/**
 * Range les pages d'une rubrique selon ses sous-groupes (« Titre : page, page »). Une page se désigne par son titre
 * ou son adresse. Les pages non citées vont dans « Autres pages », à la fin ; sans sous-groupe, une seule liste sans
 * titre.
 */
export function groupBySubgroups<T extends { slug: string; title: string }>(lines: string[], items: T[]): Subgroup<T>[] {
  if (lines.length === 0) return [{ title: "", items }];
  const byKey = new Map<string, T>();
  for (const item of items) {
    byKey.set(plain(item.slug), item);
    byKey.set(plain(item.title), item);
  }
  const placed = new Set<string>();
  const groups: Subgroup<T>[] = [];
  for (const line of lines) {
    const at = line.indexOf(":");
    const title = (at >= 0 ? line.slice(0, at) : line).trim();
    const names = at >= 0 ? line.slice(at + 1).split(",") : [];
    const found: T[] = [];
    for (const name of names) {
      const item = byKey.get(plain(name));
      if (item && !placed.has(item.slug)) {
        placed.add(item.slug);
        found.push(item);
      }
    }
    if (title) groups.push({ title, items: found });
  }
  const rest = items.filter((item) => !placed.has(item.slug));
  if (rest.length) groups.push({ title: "Autres pages", items: rest });
  return groups.filter((group) => group.items.length > 0);
}

/** Les groupes de l'accueil, dans l'ordre de leur première rubrique, chacun avec ses rubriques triées par place. */
export function homeGroups(sections: SectionSettings[]): { label: string; sections: SectionSettings[] }[] {
  const sorted = [...sections].sort((a, b) => a.homeOrder - b.homeOrder || a.name.localeCompare(b.name, "fr"));
  const groups: { label: string; sections: SectionSettings[] }[] = [];
  for (const section of sorted) {
    let group = groups.find((item) => item.label === section.group);
    if (!group) {
      group = { label: section.group, sections: [] };
      groups.push(group);
    }
    group.sections.push(section);
  }
  return groups;
}

/**
 * Une rubrique (carte 232) : sa page `SECTION`, la sorte de pages qu'elle range d'office (rubriques d'origine :
 * Compétences, Blessures…, null pour une rubrique créée par un membre) et les noms qui la désignent dans le champ
 * « Rubriques » d'une page (adresse, titre, et pour une rubrique d'origine son segment d'adresse et son nom par défaut).
 */
export type Rubric = { slug: string; title: string; type: EntryTypeName | null; names: string[] };

type Rangeable = { slug: string; title: string; type: EntryTypeName; fields: Record<string, unknown> };

/** Noms écrits dans le champ « Rubriques » d'une page. */
function rubricNames(item: Rangeable): string[] {
  return Array.isArray(item.fields.rubriques) ? item.fields.rubriques.map((name) => plain(String(name))) : [];
}

/** La page est-elle rangée dans cette rubrique ? D'office (sa sorte), ou par son champ « Rubriques ». */
export function isInRubric(item: Rangeable, rubric: Rubric): boolean {
  if (item.slug === rubric.slug) return false;
  if (rubric.type && item.type === rubric.type) return true;
  const names = new Set(rubric.names.map(plain));
  return rubricNames(item).some((name) => names.has(name));
}

/** Les rubriques d'une page, dans l'ordre de la liste donnée. */
export function rubricsOf<R extends Rubric>(item: Rangeable, rubrics: R[]): R[] {
  return rubrics.filter((rubric) => isInRubric(item, rubric));
}

/**
 * Ce que liste la page d'une rubrique : ses sous-rubriques (pages `SECTION` rangées dedans) et ses pages. Un renvoi
 * vers la rubrique elle-même n'est pas listé : son texte est déjà sur la page (ex. « Mort » dans les blessures).
 */
export function rubricContents<T extends Rangeable>(rubric: Rubric, items: T[]): { subRubrics: T[]; pages: T[] } {
  const inside = items.filter((item) => isInRubric(item, rubric) && !redirectsInto(item, rubric.slug));
  return { subRubrics: inside.filter((item) => item.type === "SECTION"), pages: inside.filter((item) => item.type !== "SECTION") };
}

function redirectsInto(item: Rangeable, slug: string): boolean {
  const target = typeof item.fields.redirect === "string" ? item.fields.redirect.split("#")[0] : "";
  return target === slug;
}

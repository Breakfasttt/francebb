/**
 * Les sortes de pages du wiki (carte 229) : nom affiché, adresse de la rubrique, description. Une page = un élément de
 * règle (une compétence, un positionnel, une prière à Nuffle…). L'ordre de ce tableau est celui de l'accueil.
 * Ce fichier n'importe rien, pour être testé seul.
 */

export type EntryTypeName =
  | "RULE"
  | "SKILL"
  | "TRAIT"
  | "TEAM"
  | "POSITIONAL"
  | "STAR_PLAYER"
  | "PRAYER"
  | "INDUCEMENT"
  | "SPECIAL_RULE"
  | "WEATHER"
  | "KICKOFF"
  | "CASUALTY"
  | "FAQ"
  | "NAF"
  | "LORE"
  | "KEYWORD"
  | "SECTION";

export interface EntryTypeInfo {
  type: EntryTypeName;
  /** Segment d'adresse de la rubrique : /competences, /equipes… */
  section: string;
  /** Nom de la rubrique (pluriel) */
  label: string;
  /** Nom d'une page (singulier), pour « Nouvelle compétence » */
  singular: string;
  description: string;
}

export const ENTRY_TYPES: EntryTypeInfo[] = [
  { type: "RULE", section: "regles", label: "Règles du jeu", singular: "règle", description: "Le déroulement d'un match : tour, actions, blocage, passe, blessures." },
  { type: "SKILL", section: "competences", label: "Compétences", singular: "compétence", description: "Une page par compétence, avec sa catégorie." },
  { type: "TRAIT", section: "traits", label: "Traits", singular: "trait", description: "Les traits des joueurs, qu'on ne choisit pas en progression." },
  { type: "TEAM", section: "equipes", label: "Équipes", singular: "équipe", description: "Les équipes, leurs joueurs, relances et règles spéciales." },
  { type: "POSITIONAL", section: "joueurs", label: "Joueurs", singular: "joueur", description: "Chaque positionnel d'équipe : caractéristiques, coût, compétences." },
  { type: "STAR_PLAYER", section: "star-players", label: "Star Players", singular: "Star Player", description: "Les Star Players, leurs équipes et leur règle spéciale." },
  { type: "PRAYER", section: "prieres-a-nuffle", label: "Prières à Nuffle", singular: "Prière à Nuffle", description: "Les résultats du tableau des Prières à Nuffle." },
  { type: "INDUCEMENT", section: "coups-de-pouce", label: "Coups de Pouce", singular: "Coup de Pouce", description: "Ce qu'une équipe peut acheter avant le match." },
  { type: "SPECIAL_RULE", section: "regles-speciales", label: "Règles spéciales", singular: "règle spéciale", description: "Les règles spéciales d'équipe." },
  { type: "WEATHER", section: "meteo", label: "Météo", singular: "météo", description: "Le tableau de la météo." },
  { type: "KICKOFF", section: "coup-d-envoi", label: "Coup d'envoi", singular: "événement de coup d'envoi", description: "Le tableau des événements du coup d'envoi." },
  { type: "CASUALTY", section: "blessures", label: "Blessures", singular: "blessure", description: "Tableaux de blessure et d'élimination, blessures persistantes." },
  { type: "FAQ", section: "faq", label: "FAQ Games Workshop", singular: "question de la FAQ", description: "Les questions-réponses officielles de Games Workshop." },
  { type: "NAF", section: "naf", label: "Recommandations NAF", singular: "recommandation NAF", description: "Les précisions de la NAF pour les tournois." },
  { type: "KEYWORD", section: "mots-cles", label: "Mots-clés", singular: "mot-clé", description: "Les mots-clés des joueurs : leur poste (Blitzeur, Gros Bras…) et leur peuple (Humain, Elfe…)." },
  { type: "LORE", section: "univers", label: "Univers du Blood Bowl", singular: "page d'univers", description: "L'histoire du jeu, ses légendes, ses ligues et les anecdotes du livre." },
];

/**
 * Page d'une rubrique (carte 230) : une par rubrique, adresse `rubrique-<rubrique>` (ex. rubrique-regles). Elle porte
 * l'introduction, l'image, les sous-groupes, le nom et la place de la rubrique sur l'accueil. Ce n'est pas une rubrique
 * de règles : elle n'est pas dans ENTRY_TYPES (accueil, panneau, choix de rubrique d'une nouvelle page).
 */
export const SECTION_INFO: EntryTypeInfo = { type: "SECTION", section: "rubriques", label: "Rubriques", singular: "rubrique", description: "Les pages des rubriques : introduction, image, sous-groupes et place sur l'accueil." };

/** Adresse de la page qui règle une rubrique. */
export function sectionEntrySlug(type: EntryTypeName): string {
  return `rubrique-${typeInfo(type).section}`;
}

const BY_TYPE = new Map([...ENTRY_TYPES, SECTION_INFO].map((info) => [info.type, info]));
const BY_SECTION = new Map([...ENTRY_TYPES, SECTION_INFO].map((info) => [info.section, info]));

export function typeInfo(type: EntryTypeName): EntryTypeInfo {
  return BY_TYPE.get(type)!;
}

export function typeFromSection(section: string): EntryTypeInfo | null {
  return BY_SECTION.get(section) ?? null;
}

/** Adresse d'une page du wiki (ses pages « modifier » et « historique » s'y ajoutent). */
export function entryPath(type: EntryTypeName, slug: string): string {
  return `/${typeInfo(type).section}/${slug}`;
}

/**
 * Rubrique d'origine réglée par une page `SECTION` (« rubrique-blessures » → Blessures), ou null pour une rubrique
 * créée par un membre (carte 232).
 */
export function builtinSectionOf(slug: string): EntryTypeInfo | null {
  if (!slug.startsWith("rubrique-")) return null;
  const info = BY_SECTION.get(slug.slice("rubrique-".length));
  return info && info.type !== "SECTION" ? info : null;
}

/**
 * Adresse où se lit une page : la page d'une rubrique d'origine se lit sur la rubrique elle-même (/blessures), une
 * rubrique créée par un membre à /rubriques/<adresse>, toute autre page à son adresse habituelle.
 */
export function viewPath(type: EntryTypeName, slug: string): string {
  const builtin = type === "SECTION" ? builtinSectionOf(slug) : null;
  return builtin ? `/${builtin.section}` : entryPath(type, slug);
}

/**
 * Identifiant d'adresse tiré d'un titre : minuscules sans accents, mots séparés par des tirets.
 * « Prière à Nuffle : Bombe ! » donne « priere-a-nuffle-bombe ».
 */
export function slugify(title: string): string {
  return title
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[’']/g, "-")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Catégories de compétences, dans l'ordre du livre (portail et boîte de navigation « Compétences »). */
export const SKILL_CATEGORIES = ["Générale", "Agilité", "Force", "Passe", "Mutation", "Scélérate"];

/**
 * Pages des catégories de compétences (rubrique Règles), par lettre d'accès des feuilles d'équipe : « G / A, F »
 * mène aux Compétences Générales, puis d'Agilité et de Force.
 */
export const SKILL_CATEGORY_PAGES: { letter: string; category: string; slug: string; title: string }[] = [
  { letter: "G", category: "Générale", slug: "competences-generales", title: "Compétences Générales" },
  { letter: "A", category: "Agilité", slug: "competences-d-agilite", title: "Compétences d'Agilité" },
  { letter: "F", category: "Force", slug: "competences-de-force", title: "Compétences de Force" },
  { letter: "P", category: "Passe", slug: "competences-de-passe", title: "Compétences de Passe" },
  { letter: "M", category: "Mutation", slug: "competences-de-mutation", title: "Compétences de Mutation" },
  { letter: "S", category: "Scélérate", slug: "competences-scelerates", title: "Compétences Scélérates" },
];

/** Lettres d'accès d'un joueur (« F, G », « G / A ») et la page de leur catégorie ; une lettre inconnue reste du texte. */
export function accessCategories(value: string): { text: string; page: (typeof SKILL_CATEGORY_PAGES)[number] | null }[] {
  return value
    .split(/[\s,/]+/)
    .filter(Boolean)
    .map((text) => ({ text, page: SKILL_CATEGORY_PAGES.find((page) => page.letter === text.toUpperCase()) ?? null }));
}

/** Page de la catégorie d'une compétence (« Générale » → Compétences Générales), ou null. */
export function skillCategoryPage(category: string) {
  return SKILL_CATEGORY_PAGES.find((page) => page.category.toLowerCase() === category.trim().toLowerCase()) ?? null;
}

/** Noms des champs dont la page porte une autre adresse que le nom lui-même. */
const LINK_ALIASES: Record<string, string> = {
  "chaine-et-boulet": "chaines-et-boulet",
  "defi-des-bas-fonds": "la-ligue-defi-des-bas-fonds",
};

/**
 * Adresses possibles de la page d'un nom cité dans un champ (compétence d'un joueur, ligue, règle spéciale), de la
 * plus probable à la moins probable : « Solitaire (4+) » mène à « solitaire-x », « Favoris de Khorne » à « favori-de ».
 */
export function linkSlugCandidates(name: string): string[] {
  const base = name.replace(/\s*\(.*\)\s*$/, "").trim();
  const slug = slugify(base);
  const candidates = [LINK_ALIASES[slug] ?? slug, `${slug}-x`];
  if (/^favoris? de\b/i.test(base)) candidates.push("favori-de");
  return [...new Set(candidates.filter(Boolean))];
}

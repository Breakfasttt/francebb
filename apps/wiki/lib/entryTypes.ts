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
  | "NAF";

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
];

const BY_TYPE = new Map(ENTRY_TYPES.map((info) => [info.type, info]));
const BY_SECTION = new Map(ENTRY_TYPES.map((info) => [info.section, info]));

export function typeInfo(type: EntryTypeName): EntryTypeInfo {
  return BY_TYPE.get(type)!;
}

export function typeFromSection(section: string): EntryTypeInfo | null {
  return BY_SECTION.get(section) ?? null;
}

/** Adresse d'une page du wiki. */
export function entryPath(type: EntryTypeName, slug: string): string {
  return `/${typeInfo(type).section}/${slug}`;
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

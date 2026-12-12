/**
 * Rubriques du wiki rangées en trois groupes, pour le panneau gauche, le tiroir du téléphone et l'accueil : le jeu
 * lui-même, les équipes et leurs joueurs, puis les sources hors livre et l'univers.
 */
import type { EntryTypeName } from "./entryTypes";

export const SECTION_GROUPS: { label: string; types: EntryTypeName[] }[] = [
  { label: "Le jeu", types: ["RULE", "SKILL", "TRAIT", "KEYWORD", "PRAYER", "KICKOFF", "WEATHER", "CASUALTY"] },
  { label: "Équipes et joueurs", types: ["TEAM", "POSITIONAL", "STAR_PLAYER", "SPECIAL_RULE", "INDUCEMENT"] },
  { label: "Sources et univers", types: ["FAQ", "NAF", "LORE"] },
];

/** Outils du wiki, sous les rubriques. */
export const WIKI_TOOLS: { href: string; label: string }[] = [
  { href: "/modifications-recentes", label: "Modifications récentes" },
  { href: "/rubriques", label: "Toutes les rubriques" },
  { href: "/hasard", label: "Page au hasard" },
  { href: "/contribuer", label: "Contribuer" },
  { href: "/rubriques/regles-du-wiki", label: "Règles du wiki" },
];

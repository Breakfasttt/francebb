/**
 * Thèmes visuels du site (ADR 0006, ADR 0009) : la liste, le thème par défaut et le cookie viennent de `@bbfrance/ui`,
 * communs à tous les services (site, wiki, BBScheme). Pour ajouter, renommer ou recolorer un thème, modifier
 * `packages/ui/src/themes/themeData.mjs` et relancer `themes:build`, jamais cette liste.
 * L'identifiant (`id`) est la valeur enregistrée dans le profil du membre (colonne `theme`) et posée sur <html>
 * (attribut `data-theme`) ; il ne change jamais (ADR-0009).
 * Ce fichier ne contient que des données : il peut être lu côté serveur comme côté navigateur.
 */
import { THEME_LIST } from "@bbfrance/ui/themes";
import { DEFAULT_THEME, THEME_COOKIE, isThemeId } from "@bbfrance/ui/theme";

export const SITE_THEMES = THEME_LIST;

export type SiteThemeId = (typeof SITE_THEMES)[number]["id"];

/** Thème donné à un nouveau membre (même valeur que la colonne `theme` du schéma Prisma). */
export const DEFAULT_SITE_THEME: SiteThemeId = DEFAULT_THEME;

/** Vrai si la valeur reçue est l'identifiant d'un des thèmes du site. */
export const isSiteTheme = (value: string): value is SiteThemeId => isThemeId(value);

/**
 * Cookie du thème choisi, commun à tous les services (option A du 11/12/2026) : c'est la référence du thème affiché,
 * pour un visiteur comme pour un membre ; le profil n'est qu'une copie, pour un nouvel appareil.
 */
export { THEME_COOKIE };

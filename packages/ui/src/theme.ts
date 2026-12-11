/**
 * Thème visuel commun à tous les services (site, wiki, BBScheme ; ADR 0006 et 0009) : le cookie qui garde le thème
 * choisi et sa lecture. Le cookie peut être posé sur le domaine parent (réglage THEME_COOKIE_DOMAIN, ex. .breakyt.fr) :
 * un thème choisi sur un service s'applique alors sur tous les autres. C'est la référence du thème affiché (option A,
 * 11/12/2026) ; le site le recopie en plus dans le profil du membre, pour un nouvel appareil.
 * Ce fichier ne contient que des données et des fonctions pures : il se lit côté serveur comme côté navigateur.
 */
import { THEME_LIST, type ThemeId } from "./themes/themeList";

export const THEME_COOKIE = "bbfrance_theme";

/** Thème par défaut (« Saison 3 » depuis le 22/11/2026), celui d'un nouveau membre et d'un visiteur. */
export const DEFAULT_THEME: ThemeId = "saison3";

/** Vrai si la valeur est l'identifiant d'un des thèmes. */
export function isThemeId(value: unknown): value is ThemeId {
  return typeof value === "string" && THEME_LIST.some((theme) => theme.id === value);
}

/**
 * Thème à afficher : le cookie s'il est valide, sinon le thème de secours donné (profil du membre sur le site), sinon
 * le thème par défaut.
 */
export function resolveTheme(cookieValue: string | undefined | null, fallback?: string | null): ThemeId {
  if (isThemeId(cookieValue)) return cookieValue;
  if (isThemeId(fallback)) return fallback;
  return DEFAULT_THEME;
}

/** Domaine du cookie accepté : un nom de domaine (avec ou sans point initial), sinon rien (cookie du seul service). */
export function safeCookieDomain(value: string | undefined | null): string | undefined {
  return value && /^\.?[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(value) ? value : undefined;
}

/** Texte de l'en-tête du cookie, gardé un an. Une préférence d'affichage : aucune donnée personnelle, aucun suivi. */
export function themeCookieString(theme: string, options: { domain?: string; secure?: boolean } = {}): string {
  const domain = safeCookieDomain(options.domain);
  return `${THEME_COOKIE}=${encodeURIComponent(theme)}; path=/; max-age=31536000; SameSite=Lax${domain ? `; Domain=${domain}` : ""}${options.secure ? "; Secure" : ""}`;
}

/**
 * @bbfrance/app-shell — coquille commune des pages des applications FranceBB (site, wiki) : mise en page avec panneau
 * gauche (SiteLayout), en-tête de page (PageHeader), bouton de retour et historique de navigation interne.
 * Dépend de Next.js (liens, navigation) : réservé aux applications Next.js du dépôt. Les règles d'apparence sont dans
 * DESIGN.md (racine du dépôt).
 */
export { default as SiteLayout, PanelLink, PanelTitle, panelItemClass } from "./SiteLayout";
export { default as PageHeader } from "./PageHeader";
export { default as BackButton } from "./BackButton";
export { canGoBackInApp, hasInAppHistory, nextHistoryStack, recordPathname } from "./inAppHistory";

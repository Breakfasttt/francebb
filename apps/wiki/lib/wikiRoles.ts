/**
 * Droits dans le wiki (carte 229). Les rôles sont propres au wiki : le hub ne transmet aucun rôle (ADR 0003 et 0007).
 * - CONTRIBUTOR : tout membre connecté ; propose des modifications et des pages.
 * - REVIEWER : valide ou refuse les propositions des autres.
 * - ADMIN : comme un relecteur, et nomme les relecteurs, masque une page, règle le wiki.
 * Le premier admin vient du réglage WIKI_ADMIN_SUBS (identifiants du hub séparés par des virgules).
 * Ces règles reçoivent le membre en paramètre et ne lisent jamais la session : l'action serveur s'en charge.
 * Ce fichier n'importe rien, pour être testé seul (tests/unit/wikiRoles.test.mjs).
 */

export type WikiRoleName = "CONTRIBUTOR" | "REVIEWER" | "ADMIN";
export type WikiActor = { id: string; role: WikiRoleName; isBanned: boolean };

export function canPropose(member: WikiActor | null): boolean {
  return !!member && !member.isBanned;
}

export function canReview(member: WikiActor | null): boolean {
  return canPropose(member) && (member!.role === "REVIEWER" || member!.role === "ADMIN");
}

/** Un relecteur ne valide pas sa propre proposition ; un admin le peut (wiki naissant, peu de relecteurs). */
export function canReviewRevision(member: WikiActor | null, revisionAuthorId: string | null): boolean {
  if (!canReview(member)) return false;
  return member!.role === "ADMIN" || member!.id !== revisionAuthorId;
}

export function isAdmin(member: WikiActor | null): boolean {
  return canPropose(member) && member!.role === "ADMIN";
}

/** Identifiants du hub déclarés admins par le réglage WIKI_ADMIN_SUBS. */
export function bootstrapAdminSubs(setting: string | undefined): Set<string> {
  return new Set((setting ?? "").split(",").map((sub) => sub.trim()).filter(Boolean));
}

/** Nombre maximum de propositions en attente par membre, contre l'envoi en masse. */
export const MAX_PENDING_PER_MEMBER = 30;

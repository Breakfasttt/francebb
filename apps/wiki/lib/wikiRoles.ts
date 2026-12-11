/**
 * Droits dans le wiki (cartes 229 et 230). Les rôles sont propres au wiki : le hub ne transmet aucun rôle (ADR 0003
 * et 0007). Depuis la carte 230, il n'y a plus de relecture : toute personne connectée et non bannie publie
 * directement, et peut revenir à une version précédente d'une page (l'historique sert de filet de sécurité).
 * - CONTRIBUTOR et REVIEWER : publient et annulent (REVIEWER n'a plus de droit en plus, le rôle reste en base).
 * - ADMIN : en plus, change les rôles, masque une page, règle le wiki (contenu de Games Workshop masqué).
 * Le premier admin vient du réglage WIKI_ADMIN_SUBS (identifiants du hub séparés par des virgules).
 * Ces règles reçoivent le membre en paramètre et ne lisent jamais la session : l'action serveur s'en charge.
 * Ce fichier n'importe rien, pour être testé seul (tests/unit/wikiRoles.test.mjs).
 */

export type WikiRoleName = "CONTRIBUTOR" | "REVIEWER" | "ADMIN";
export type WikiActor = { id: string; role: WikiRoleName; isBanned: boolean };

/** Publier une modification, créer une page, revenir à une version précédente. */
export function canEdit(member: WikiActor | null): boolean {
  return !!member && !member.isBanned;
}

export function isAdmin(member: WikiActor | null): boolean {
  return canEdit(member) && member!.role === "ADMIN";
}

/** Identifiants du hub déclarés admins par le réglage WIKI_ADMIN_SUBS. */
export function bootstrapAdminSubs(setting: string | undefined): Set<string> {
  return new Set((setting ?? "").split(",").map((sub) => sub.trim()).filter(Boolean));
}

/** Nombre maximum de modifications par membre et par heure, contre le vandalisme en masse. */
export const MAX_EDITS_PER_HOUR = 60;

/** La limite est-elle atteinte ? (`recentEdits` : modifications du membre sur la dernière heure) */
export function overEditLimit(recentEdits: number): boolean {
  return recentEdits >= MAX_EDITS_PER_HOUR;
}

/**
 * Traitement des événements signés du hub par le wiki (ADR 0007), appelé par app/api/hub/events/route.ts après
 * vérification (receiveHubEvent de @bbfrance/hub-client). Chaque traitement écrit l'état reçu : le rejouer ne change rien.
 * - user.updated : pseudo et avatar ; lève un bannissement venu du hub.
 * - user.banned, user.deletion_scheduled : plus aucune action possible dans le wiki.
 * - user.deletion_cancelled : accès rendu.
 * - user.deleted : le membre est anonymisé. Ses versions validées restent (le texte des règles appartient au wiki),
 *   mais ne portent plus son nom.
 */
import type { HubEvent } from "@bbfrance/hub-client";
import { prisma } from "@/lib/prisma";

type HubProfile = { name?: string; image?: string | null };

export async function handleHubEvent(event: HubEvent): Promise<void> {
  const member = await prisma.wikiMember.findUnique({ where: { hubSub: event.data.userId }, select: { id: true } });
  if (!member) return;
  switch (event.type) {
    case "user.updated": {
      const profile = event.data.profile as HubProfile | undefined;
      await prisma.wikiMember.update({
        where: { id: member.id },
        data: {
          ...(profile?.name ? { name: profile.name } : {}),
          ...(profile ? { image: profile.image ?? null } : {}),
          ...(event.data.banned === false ? { isBanned: false } : {}),
        },
      });
      break;
    }
    case "user.banned":
    case "user.deletion_scheduled":
      await prisma.wikiMember.update({ where: { id: member.id }, data: { isBanned: true } });
      break;
    case "user.deletion_cancelled":
      await prisma.wikiMember.update({ where: { id: member.id }, data: { isBanned: false } });
      break;
    case "user.deleted":
      await prisma.wikiMember.update({
        where: { id: member.id },
        data: { name: "Compte supprimé", image: null, isBanned: true, role: "CONTRIBUTOR", hubSub: `supprime:${member.id}` },
      });
      break;
  }
}

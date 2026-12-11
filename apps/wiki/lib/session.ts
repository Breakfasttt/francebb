/**
 * Le membre connecté au wiki, relu en base à chaque appel : rôle et bannissement sont toujours à jour (un
 * bannissement venu du hub prend effet à la requête suivante). Toute action serveur commence par getWikiMember().
 */
import { cache } from "react";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import type { WikiActor } from "@/lib/wikiRoles";

export type WikiMemberSession = WikiActor & { name: string; image: string | null };

/** Le membre connecté et non banni, ou null. */
export const getWikiMember = cache(async (): Promise<WikiMemberSession | null> => {
  const session = await auth();
  if (!session?.memberId) return null;
  const member = await prisma.wikiMember.findUnique({
    where: { id: session.memberId },
    select: { id: true, role: true, isBanned: true, name: true, image: true },
  });
  return member && !member.isBanned ? member : null;
});

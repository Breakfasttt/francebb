/**
 * Validation d'une proposition (carte 229) : la version devient la version courante de la page, le titre de la page
 * suit, et les liens de la page sont recalculés (balises [wiki] du texte, champ « Règles précisées » d'une FAQ ou d'une
 * recommandation NAF). Le relecteur est passé en paramètre : cette règle ne lit jamais la session.
 */
import type { Prisma } from "@/prisma/generated-client";
import { extractWikiSlugs } from "@/lib/wikiText";

type Tx = Prisma.TransactionClient;

/** Recalcule les liens sortants d'une page à partir de sa version courante. */
export async function rebuildLinks(tx: Tx, entryId: string, revision: { officialText: string; translation: string; body: string; tips: string; history: string; fields: Prisma.JsonValue }) {
  const mentioned = extractWikiSlugs([revision.officialText, revision.translation, revision.body, revision.tips, revision.history].join("\n"));
  const fields = (revision.fields ?? {}) as Record<string, unknown>;
  const clarified = Array.isArray(fields.clarifies) ? fields.clarifies.map(String) : [];
  const targets = await tx.entry.findMany({ where: { slug: { in: [...mentioned, ...clarified] } }, select: { id: true, slug: true } });
  const idBySlug = new Map(targets.map((target) => [target.slug, target.id]));
  await tx.entryLink.deleteMany({ where: { fromId: entryId } });
  const links = [
    ...mentioned.map((slug) => ({ fromId: entryId, toId: idBySlug.get(slug), kind: "MENTIONS" as const })),
    ...clarified.map((slug) => ({ fromId: entryId, toId: idBySlug.get(slug), kind: "CLARIFIES" as const })),
  ].filter((link): link is { fromId: string; toId: string; kind: "MENTIONS" | "CLARIFIES" } => !!link.toId && link.toId !== entryId);
  if (links.length) await tx.entryLink.createMany({ data: links, skipDuplicates: true });
}

/** Rend une version courante (validation par un relecteur, ou import). */
export async function publishRevision(tx: Tx, revisionId: string, reviewerId: string | null, note: string | null) {
  const revision = await tx.revision.update({
    where: { id: revisionId },
    data: { status: "APPROVED", reviewerId, reviewNote: note, reviewedAt: new Date() },
    select: { id: true, entryId: true, title: true, officialText: true, translation: true, body: true, tips: true, history: true, fields: true },
  });
  await tx.entry.update({ where: { id: revision.entryId }, data: { currentRevisionId: revision.id, title: revision.title } });
  await rebuildLinks(tx, revision.entryId, revision);
  return revision;
}

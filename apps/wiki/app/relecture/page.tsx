/**
 * File de relecture : propositions en attente, la plus ancienne en premier. Visible par les relecteurs et les admins ;
 * un contributeur y voit seulement ses propres propositions.
 */
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { PageHeader, SiteLayout } from "@bbfrance/app-shell";
import { EmptyState } from "@bbfrance/ui";
import { prisma } from "@/lib/prisma";
import { getWikiMember } from "@/lib/session";
import { canReview, isAdmin } from "@/lib/wikiRoles";
import { typeInfo, type EntryTypeName } from "@/lib/entryTypes";

export const metadata: Metadata = { title: "Relecture" };

export default async function ReviewQueuePage() {
  const member = await getWikiMember();
  if (!member) redirect("/connexion?callbackUrl=/relecture");
  const reviewer = canReview(member);
  const pending = await prisma.revision.findMany({
    where: { status: "PENDING", ...(reviewer ? {} : { authorId: member.id }) },
    orderBy: { createdAt: "asc" },
    take: 100,
    select: { id: true, title: true, summary: true, createdAt: true, baseRevisionId: true, author: { select: { name: true } }, entry: { select: { type: true, currentRevisionId: true } } },
  });
  return (
    <SiteLayout
      header={<PageHeader title={reviewer ? "Relecture" : "Mes propositions"} subtitle={`${pending.length} proposition${pending.length > 1 ? "s" : ""} en attente`} backHref="/" />}
      aside={isAdmin(member) ? <Link href="/membres" className="text-bb-text underline">Gérer les relecteurs</Link> : undefined}
    >
      {pending.length === 0 ? (
        <EmptyState title="Rien à relire">Toutes les propositions ont été traitées.</EmptyState>
      ) : (
        <ul className="divide-y divide-bb-border border-y border-bb-border">
          {pending.map((revision) => {
            const isNewPage = !revision.entry.currentRevisionId;
            const outdated = !isNewPage && revision.baseRevisionId !== revision.entry.currentRevisionId;
            return (
              <li key={revision.id}>
                <Link href={`/relecture/${revision.id}`} className="group flex flex-col gap-0.5 px-1 py-3 no-underline hover:bg-bb-surface-2">
                  <span className="flex flex-wrap items-baseline gap-x-3">
                    <span className="font-semibold text-bb-text group-hover:text-bb-accent-text">{revision.title}</span>
                    <span className="text-sm text-bb-text-muted">{typeInfo(revision.entry.type as EntryTypeName).label}{isNewPage ? " · nouvelle page" : ""}{outdated ? " · la page a changé depuis" : ""}</span>
                  </span>
                  <span className="text-sm text-bb-text-muted">
                    {revision.author?.name ?? "Import"} · {revision.createdAt.toLocaleDateString("fr-FR")}
                    {revision.summary && ` · ${revision.summary}`}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </SiteLayout>
  );
}

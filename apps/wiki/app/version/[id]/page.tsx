/**
 * Une version d'une page (cartes 229 et 230) : qui l'a écrite, quand, son résumé, et ce qu'elle a changé par rapport
 * à la version d'avant. Visible de tous. Une personne connectée peut revenir à cette version si ce n'est pas celle
 * qui est affichée.
 */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader, SiteLayout } from "@bbfrance/app-shell";
import { prisma } from "@/lib/prisma";
import { getWikiMember } from "@/lib/session";
import { canEdit } from "@/lib/wikiRoles";
import { entryPath, typeInfo, type EntryTypeName } from "@/lib/entryTypes";
import RestoreButton from "@/app/components/RestoreButton";
import RevisionDiff from "@/app/components/RevisionDiff";
import WikiAside from "@/app/components/WikiAside";

export const metadata: Metadata = { title: "Version d'une page" };

const DIFF_SELECT = { title: true, officialText: true, sourceRef: true, translation: true, body: true, tips: true, history: true, fields: true } as const;

export default async function VersionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [member, revision] = await Promise.all([
    getWikiMember(),
    prisma.revision.findFirst({
      where: { id, status: "APPROVED", entry: { hidden: false } },
      select: {
        ...DIFF_SELECT,
        id: true,
        entryId: true,
        summary: true,
        reviewedAt: true,
        createdAt: true,
        importSource: true,
        author: { select: { name: true } },
        entry: { select: { type: true, slug: true, title: true, currentRevisionId: true } },
      },
    }),
  ]);
  if (!revision) notFound();
  const published = revision.reviewedAt ?? revision.createdAt;
  const previous = await prisma.revision.findFirst({
    where: { entryId: revision.entryId, status: "APPROVED", reviewedAt: { lt: published } },
    orderBy: { reviewedAt: "desc" },
    select: DIFF_SELECT,
  });
  const type = revision.entry.type as EntryTypeName;
  const path = entryPath(type, revision.entry.slug);
  const isCurrent = revision.entry.currentRevisionId === revision.id;
  return (
    <SiteLayout
      header={<PageHeader title={revision.title} subtitle={`${typeInfo(type).label} · version du ${published.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}`} backHref={`${path}/historique`} className="px-0 lg:px-0 xl:px-0" />}
      aside={<WikiAside active={type} />}
    >
      <div className="flex max-w-3xl flex-col gap-5">
        <p className="text-sm text-bb-text-muted">
          {revision.author ? `Par ${revision.author.name}` : `Saisie du livre${revision.importSource && revision.importSource !== "saisie du livre" ? ` (${revision.importSource})` : ""}`}
          {isCurrent ? " · c'est la version affichée" : ""}
          {" · "}
          <Link href={path} className="text-bb-text underline underline-offset-4">Voir la page</Link>
          {" · "}
          <Link href={`${path}/historique`} className="text-bb-text underline underline-offset-4">Historique</Link>
        </p>
        {revision.summary && <p className="text-bb-text">{revision.summary}</p>}
        {canEdit(member) && !isCurrent && <div><RestoreButton revisionId={revision.id} label="Revenir à cette version" title="Revenir à cette version ?" /></div>}
        <h2 className="font-bb-heading text-bb-text">Ce que cette version a changé</h2>
        <RevisionDiff type={type} before={previous} after={revision} />
      </div>
    </SiteLayout>
  );
}

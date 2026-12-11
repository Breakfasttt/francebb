/**
 * Une proposition : ses changements par rapport à la version courante de la page, et les boutons de relecture.
 * Si la page a changé depuis la proposition, on le dit : la comparaison se fait toujours avec la version courante.
 */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { PageHeader, SiteLayout } from "@bbfrance/app-shell";
import { prisma } from "@/lib/prisma";
import { getWikiMember } from "@/lib/session";
import { canReview, canReviewRevision } from "@/lib/wikiRoles";
import { entryPath, typeInfo, type EntryTypeName } from "@/lib/entryTypes";
import RevisionDiff from "@/app/components/RevisionDiff";
import ReviewActions from "@/app/components/ReviewActions";
import WikiText from "@/app/components/WikiText";

export const metadata: Metadata = { title: "Proposition" };

const STATUS: Record<string, string> = { PENDING: "En attente de relecture", APPROVED: "Validée", REJECTED: "Refusée", WITHDRAWN: "Retirée par son auteur" };
const DIFF_SELECT = { title: true, officialText: true, sourceRef: true, translation: true, body: true, tips: true, history: true, fields: true } as const;

export default async function RevisionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const member = await getWikiMember();
  if (!member) redirect(`/connexion?callbackUrl=/relecture/${id}`);
  const revision = await prisma.revision.findUnique({
    where: { id },
    select: {
      ...DIFF_SELECT,
      id: true,
      status: true,
      summary: true,
      reviewNote: true,
      authorId: true,
      baseRevisionId: true,
      createdAt: true,
      author: { select: { name: true } },
      entry: { select: { type: true, slug: true, title: true, currentRevisionId: true, currentRevision: { select: DIFF_SELECT } } },
    },
  });
  // Une proposition n'est visible que de son auteur et des relecteurs
  if (!revision || (revision.authorId !== member.id && !canReview(member))) notFound();
  const type = revision.entry.type as EntryTypeName;
  const outdated = revision.status === "PENDING" && !!revision.entry.currentRevisionId && revision.baseRevisionId !== revision.entry.currentRevisionId;
  const isPending = revision.status === "PENDING";
  return (
    <SiteLayout
      header={<PageHeader title={revision.title} subtitle={`${typeInfo(type).label} · ${STATUS[revision.status]}`} backHref="/relecture" className="px-0 lg:px-0 xl:px-0" />}
      aside={
        isPending ? (
          <ReviewActions revisionId={revision.id} canReview={canReviewRevision(member, revision.authorId)} canWithdraw={revision.authorId === member.id} />
        ) : undefined
      }
      asideOnMobile="bottom"
    >
      <div className="flex max-w-3xl flex-col gap-5">
        <p className="text-sm text-bb-text-muted">
          Proposée par {revision.author?.name ?? "l'import"} le {revision.createdAt.toLocaleDateString("fr-FR")}
          {revision.entry.currentRevisionId && (
            <>
              {" · "}
              <Link href={entryPath(type, revision.entry.slug)} className="underline">Voir la page actuelle</Link>
            </>
          )}
        </p>
        {revision.summary && <p className="text-bb-text">{revision.summary}</p>}
        {revision.reviewNote && (
          <div className="rounded-bb-md border border-bb-border bg-bb-surface p-3">
            <p className="font-bb-heading text-sm text-bb-text-muted">Message du relecteur</p>
            <p className="whitespace-pre-wrap text-bb-text">{revision.reviewNote}</p>
          </div>
        )}
        {outdated && <p className="rounded-bb-md border border-bb-border bg-bb-surface-2 p-3 text-bb-text">La page a changé depuis cette proposition : vérifie que la proposition n&apos;efface pas la modification la plus récente.</p>}
        <h2 className="font-bb-heading text-bb-text">Changements</h2>
        <RevisionDiff type={type} before={revision.entry.currentRevision} after={revision} />
        <details>
          <summary className="min-h-11 cursor-pointer content-center font-semibold text-bb-text">Aperçu du texte officiel</summary>
          <WikiText text={revision.officialText} />
        </details>
      </div>
    </SiteLayout>
  );
}

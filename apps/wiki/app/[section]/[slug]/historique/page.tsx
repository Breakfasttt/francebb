/** Historique d'une page : toutes ses versions validées, la plus récente en premier, avec leurs changements. */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader, SiteLayout } from "@bbfrance/app-shell";
import { prisma } from "@/lib/prisma";
import { entryPath, typeFromSection, type EntryTypeName } from "@/lib/entryTypes";
import RevisionDiff from "@/app/components/RevisionDiff";
import WikiAside from "@/app/components/WikiAside";

type Props = { params: Promise<{ section: string; slug: string }> };

export const metadata: Metadata = { title: "Historique" };

export default async function HistoryPage({ params }: Props) {
  const { section, slug } = await params;
  const info = typeFromSection(section);
  if (!info) notFound();
  const entry = await prisma.entry.findFirst({
    where: { type: info.type, slug, hidden: false },
    select: {
      title: true,
      type: true,
      slug: true,
      revisions: {
        where: { status: "APPROVED" },
        orderBy: { reviewedAt: "desc" },
        take: 50,
        select: { id: true, title: true, officialText: true, sourceRef: true, translation: true, body: true, tips: true, history: true, fields: true, summary: true, reviewedAt: true, importSource: true, author: { select: { name: true } }, reviewer: { select: { name: true } } },
      },
    },
  });
  if (!entry) notFound();
  const path = entryPath(entry.type as EntryTypeName, entry.slug);
  return (
    <SiteLayout header={<PageHeader title="Historique" subtitle={<Link href={path}>{entry.title}</Link>} backHref={path} />} aside={<WikiAside />}>
      <ol className="flex flex-col gap-8">
        {entry.revisions.map((revision, index) => (
          <li key={revision.id} className="flex flex-col gap-3 border-t border-bb-border pt-4">
            <p className="text-sm text-bb-text-muted">
              <span className="font-semibold text-bb-text">{revision.reviewedAt?.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}</span>
              {" · "}
              {revision.author ? `proposée par ${revision.author.name}` : `saisie du livre${revision.importSource ? ` (${revision.importSource})` : ""}`}
              {revision.reviewer && `, validée par ${revision.reviewer.name}`}
            </p>
            {revision.summary && <p className="text-bb-text">{revision.summary}</p>}
            <RevisionDiff type={entry.type as EntryTypeName} before={entry.revisions[index + 1] ?? null} after={revision} />
          </li>
        ))}
      </ol>
    </SiteLayout>
  );
}

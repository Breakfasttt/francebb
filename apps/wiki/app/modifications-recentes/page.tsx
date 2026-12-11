/** Modifications récentes : les 100 dernières versions validées, la plus récente en premier. */
import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader, SiteLayout } from "@bbfrance/app-shell";
import { EmptyState } from "@bbfrance/ui";
import { entryPath, typeInfo, type EntryTypeName } from "@/lib/entryTypes";
import { getRecentChanges } from "@/lib/entries";
import WikiAside from "../components/WikiAside";

export const metadata: Metadata = { title: "Modifications récentes" };

export default async function RecentChangesPage() {
  const changes = await getRecentChanges(100);
  return (
    <SiteLayout header={<PageHeader title="Modifications récentes" subtitle="Les dernières versions validées des pages." backHref="/" className="px-0 lg:px-0 xl:px-0" />} aside={<WikiAside />}>
      {changes.length === 0 ? (
        <EmptyState title="Aucune modification pour l'instant" />
      ) : (
        <ul className="divide-y divide-bb-border border-y border-bb-border text-sm">
          {changes.map((change) => {
            const type = change.entry.type as EntryTypeName;
            return (
              <li key={change.id} className="flex flex-wrap items-baseline gap-x-3 px-1 py-2.5">
                <span className="w-24 shrink-0 text-bb-text-muted tabular-nums">{change.reviewedAt?.toLocaleDateString("fr-FR")}</span>
                <Link href={entryPath(type, change.entry.slug)} className="font-semibold text-bb-text hover:text-bb-accent-text">{change.title}</Link>
                <span className="text-bb-text-muted">{typeInfo(type).label}</span>
                <span className="text-bb-text-muted">· {change.author?.name ?? "saisie du livre"}</span>
                {change.summary && change.author && <span className="text-bb-text">· {change.summary}</span>}
                <Link href={`${entryPath(type, change.entry.slug)}/historique`} className="text-bb-text-muted underline underline-offset-4 hover:text-bb-text">historique</Link>
              </li>
            );
          })}
        </ul>
      )}
    </SiteLayout>
  );
}

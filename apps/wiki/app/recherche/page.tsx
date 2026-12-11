/** Recherche dans le wiki : titres, textes officiels, traductions et notes des versions courantes. */
import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader, SiteLayout } from "@bbfrance/app-shell";
import { Button, EmptyState, Input } from "@bbfrance/ui";
import { headlineSnippet } from "@bbfrance/search";
import { entryPath, typeInfo } from "@/lib/entryTypes";
import { searchEntries } from "@/lib/entries";
import WikiAside from "@/app/components/WikiAside";

export const metadata: Metadata = { title: "Recherche" };

type Props = { searchParams: Promise<{ q?: string }> };

export default async function SearchPage({ searchParams }: Props) {
  const q = ((await searchParams).q ?? "").trim().slice(0, 200);
  const results = q.length >= 2 ? await searchEntries(q) : [];
  return (
    <SiteLayout header={<PageHeader title="Recherche" backHref="/" />} aside={<WikiAside />}>
      <form role="search" className="flex max-w-2xl gap-2">
        <label htmlFor="search-q" className="sr-only">Mots cherchés</label>
        <Input id="search-q" name="q" type="search" defaultValue={q} placeholder="ex. esquive, blocage, prière" autoFocus={!q} />
        <Button type="submit" variant="primary" size="tap">Chercher</Button>
      </form>
      {q.length >= 2 && results.length === 0 && <EmptyState title="Aucune page trouvée">Essaie un autre mot, ou un mot plus court.</EmptyState>}
      {results.length > 0 && (
        <ul className="divide-y divide-bb-border border-y border-bb-border">
          {results.map((result) => (
            <li key={result.slug}>
              <Link href={entryPath(result.type, result.slug)} className="group flex flex-col gap-1 px-1 py-3 no-underline hover:bg-bb-surface-2">
                <span className="flex flex-wrap items-baseline gap-x-3">
                  <span className="font-semibold text-bb-text group-hover:text-bb-accent-text">{result.title}</span>
                  <span className="text-sm text-bb-text-muted">{typeInfo(result.type).label}</span>
                </span>
                <span className="text-sm text-bb-text-muted">
                  {headlineSnippet(result.headline, result.headline).map((part, index) =>
                    part.match ? <mark key={index} className="bg-bb-accent-soft text-bb-text">{part.text}</mark> : <span key={index}>{part.text}</span>
                  )}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </SiteLayout>
  );
}

/**
 * Recherche dans le wiki : titres, textes officiels, traductions et notes des versions courantes. La page dont le
 * titre correspond passe en tête ; on peut limiter à une rubrique (`?rubrique=competences`). Sans mot cherché, des
 * exemples à toucher ; sans résultat, la même aide et l'accès à toutes les rubriques. Une page-renvoi (carte 232)
 * reste dans les résultats : elle mène à la page visée, et un second lien ouvre la page-renvoi elle-même.
 */
import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader, SiteLayout } from "@bbfrance/app-shell";
import { Button, EmptyState, Input, Label, Select } from "@bbfrance/ui";
import { headlineSnippet } from "@bbfrance/search";
import { ENTRY_TYPES, entryPath, typeFromSection, typeInfo } from "@/lib/entryTypes";
import { getWikiIndex, searchEntries } from "@/lib/entries";
import { parseRedirect } from "@/lib/entryFields";
import WikiAside from "@/app/components/WikiAside";

export const metadata: Metadata = { title: "Recherche" };

type Props = { searchParams: Promise<{ q?: string; rubrique?: string }> };

const EXAMPLES = ["blocage", "esquive", "poussée à la chaîne", "prière à Nuffle", "apothicaire", "météo"];

function Examples() {
  return (
    <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-bb-text-muted">
      <span>Par exemple :</span>
      {EXAMPLES.map((example) => (
        <Link key={example} href={`/recherche?q=${encodeURIComponent(example)}`} className="inline-flex min-h-11 items-center text-bb-text underline decoration-bb-border underline-offset-4 hover:text-bb-accent-text">{example}</Link>
      ))}
    </p>
  );
}

export default async function SearchPage({ searchParams }: Props) {
  const params = await searchParams;
  const q = (params.q ?? "").trim().slice(0, 200);
  const section = typeFromSection(params.rubrique ?? "");
  const [results, index] = await Promise.all([q.length >= 2 ? searchEntries(q, 30, section?.type ?? null) : Promise.resolve([]), getWikiIndex()]);
  return (
    <SiteLayout header={<PageHeader title="Recherche" backHref="/" className="px-0 lg:px-0 xl:px-0" />} aside={<WikiAside />}>
      <form role="search" className="flex max-w-3xl flex-col gap-3">
        <div className="flex gap-2">
          <label htmlFor="search-q" className="sr-only">Mots cherchés</label>
          <Input id="search-q" name="q" type="search" defaultValue={q} placeholder="ex. esquive, blocage, prière" autoFocus={!q} className="border-bb-text-muted/50 bg-bb-surface" />
          <Button type="submit" variant="secondary" size="tap">Chercher</Button>
        </div>
        <div className="flex flex-col gap-1 sm:max-w-72">
          <Label htmlFor="search-rubrique">Rubrique</Label>
          <Select id="search-rubrique" name="rubrique" defaultValue={section?.section ?? ""}>
            <option value="">Toutes les rubriques</option>
            {ENTRY_TYPES.map((info) => (
              <option key={info.type} value={info.section}>{info.label}</option>
            ))}
          </Select>
        </div>
      </form>
      {q.length < 2 && <Examples />}
      {q.length >= 2 && results.length === 0 && (
        <div className="flex flex-col gap-3">
          <EmptyState title="Aucune page trouvée">
            {section ? `Rien dans « ${section.label} ». Essaie dans toutes les rubriques, ou un mot plus court.` : "Essaie un autre mot, ou un mot plus court."}
          </EmptyState>
          <Examples />
        </div>
      )}
      {results.length > 0 && (
        <div className="flex flex-col gap-2">
          <p className="text-sm text-bb-text-muted" aria-live="polite">
            {results.length >= 30 ? "Les 30 premiers résultats" : `${results.length} résultat${results.length > 1 ? "s" : ""}`}
            {section && ` dans « ${section.label} »`}
          </p>
          <ul className="divide-y divide-bb-border border-y border-bb-border">
            {results.map((result) => {
              const redirect = parseRedirect(result.redirect);
              const target = redirect ? index.find((item) => item.slug === redirect.slug) : undefined;
              return (
              <li key={result.slug} className="flex flex-col">
                <Link href={entryPath(result.type, result.slug)} className="group flex flex-col gap-1 px-1 py-3 no-underline hover:bg-bb-surface-2">
                  <span className="flex flex-wrap items-baseline gap-x-3">
                    <span className="font-semibold text-bb-text group-hover:text-bb-accent-text">{result.title}</span>
                    <span className="text-sm text-bb-text-muted">{redirect ? `renvoie vers ${target?.title ?? redirect.slug}` : typeInfo(result.type).label}</span>
                  </span>
                  <span className="text-sm text-bb-text-muted max-lg:line-clamp-2">
                    {headlineSnippet(result.headline, result.headline).map((part, index) =>
                      part.match ? <mark key={index} className="bg-bb-accent-soft text-bb-text">{part.text}</mark> : <span key={index}>{part.text}</span>
                    )}
                  </span>
                </Link>
                {redirect && (
                  <Link href={`${entryPath(result.type, result.slug)}?renvoi=non`} className="mb-2 inline-flex min-h-11 items-center self-start px-1 text-sm text-bb-text-muted underline decoration-bb-border underline-offset-4 hover:text-bb-accent-text">
                    Ouvrir la page-renvoi<span className="sr-only"> {result.title}</span>
                  </Link>
                )}
              </li>
              );
            })}
          </ul>
        </div>
      )}
    </SiteLayout>
  );
}

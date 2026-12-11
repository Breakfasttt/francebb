/** Page introuvable du wiki : reste dans le site, propose la recherche (préremplie avec l'adresse) et l'accueil. */
import Link from "next/link";
import { PageHeader, SiteLayout } from "@bbfrance/app-shell";
import SearchBox from "./components/SearchBox";
import WikiAside from "./components/WikiAside";

export default function NotFound() {
  return (
    <SiteLayout header={<PageHeader title="Page introuvable" subtitle="Cette page n'existe pas, ou elle a changé d'adresse." backHref={null} className="px-0 lg:px-0 xl:px-0" />} aside={<WikiAside />}>
      <div className="flex max-w-2xl flex-col gap-4">
        <SearchBox id="not-found-search" fromPath />
        <p className="text-sm text-bb-text-muted">
          Tape le nom de la règle ou du joueur, ou repars de <Link href="/" className="text-bb-text underline underline-offset-4">l&apos;accueil des règles</Link>.
        </p>
      </div>
    </SiteLayout>
  );
}

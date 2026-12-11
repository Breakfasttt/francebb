/**
 * Accueil du wiki : une porte d'entrée simple vers les rubriques, rangées en trois groupes (le jeu, les équipes et
 * leurs joueurs, les sources et l'univers). Chaque rubrique a une image qui la représente (photo de Games Workshop
 * en lien direct, jamais copiée, cachée avec le reste du contenu de Games Workshop si le réglage gwContentHidden est
 * posé) ; sans image, la case garde le nom seul. Sur téléphone, un champ de recherche ouvre la page (sur ordinateur,
 * celui de la barre du haut suffit) ; sur ordinateur, le panneau gauche ne répète pas les rubriques de la grille.
 */
import Link from "next/link";
import { PageHeader, SiteLayout } from "@bbfrance/app-shell";
import { Button } from "@bbfrance/ui";
import { typeInfo } from "@/lib/entryTypes";
import { countByType, isGwContentHidden } from "@/lib/entries";
import { SECTION_IMAGES } from "@/lib/sectionImages";
import { SECTION_GROUPS } from "@/lib/sectionGroups";
import { getWikiMember } from "@/lib/session";
import SearchBox from "./components/SearchBox";
import Thumb from "./components/Thumb";
import WikiAside from "./components/WikiAside";

export default async function HomePage() {
  const [counts, member, gwHidden] = await Promise.all([countByType(), getWikiMember(), isGwContentHidden()]);
  return (
    <SiteLayout
      header={<PageHeader title="Règles de Blood Bowl" subtitle="Le livre de 2025, la FAQ de Games Workshop, les recommandations de la NAF et le Spike! Journal." backHref={null} className="px-0 lg:px-0 xl:px-0" />}
      aside={
        <WikiAside
          sections={false}
          action={
            <Button asChild variant="secondary" size="tap">
              <Link href={member ? "/nouvelle-page" : "/connexion?callbackUrl=/nouvelle-page"}>Proposer une page</Link>
            </Button>
          }
        />
      }
    >
      <div className="flex flex-col gap-10">
        <SearchBox id="home-search" className="lg:hidden" />
        {SECTION_GROUPS.map((group, groupIndex) => (
          <section key={group.label} aria-labelledby={`groupe-${groupIndex}`} className="flex flex-col gap-4">
            <h2 id={`groupe-${groupIndex}`} className="border-b border-bb-border pb-2 font-bb-heading text-lg text-bb-text">{group.label}</h2>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 xl:grid-cols-4">
              {group.types.map((type) => {
                const info = typeInfo(type);
                const image = gwHidden ? null : SECTION_IMAGES[type] ?? null;
                return (
                  <li key={type}>
                    <Link href={`/${info.section}`} className="group flex flex-col gap-2 text-bb-text no-underline">
                      <div className="aspect-[3/2] w-full overflow-hidden rounded-bb-sm border border-bb-border bg-bb-surface-2 transition-colors duration-150 group-hover:border-bb-accent-text motion-reduce:transition-none">
                        {image && <Thumb src={image.src} className={`size-full ${image.cutout ? "wiki-cutout object-contain p-2" : "object-cover"} ${image.top ? "object-top" : ""}`} />}
                      </div>
                      <span className="leading-snug">
                        <span className="font-semibold group-hover:text-bb-accent-text">{info.label}</span>{" "}
                        <span className="whitespace-nowrap text-sm text-bb-text-muted tabular-nums">{counts.get(type) ?? 0}</span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
        <p className="text-xs text-bb-text-muted">Photos des figurines © Games Workshop, affichées depuis Warhammer Community.</p>
      </div>
    </SiteLayout>
  );
}

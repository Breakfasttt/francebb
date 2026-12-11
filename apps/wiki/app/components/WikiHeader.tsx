/**
 * Barre du haut du wiki : le nom FranceBB, la mention « Règles », la recherche (sur ordinateur ; sur téléphone, une
 * icône mène à la page de recherche) et le compte : « Connexion » pour un visiteur, sinon le pseudo, et « Relecture »
 * pour les relecteurs. Le bouton « Changer de thème » ouvre le choix commun à tous les services. Sur téléphone, le
 * bouton « Rubriques » (à gauche) ouvre le tiroir des rubriques.
 */
import Link from "next/link";
import { Search } from "lucide-react";
import { BrandName, Button } from "@bbfrance/ui";
import { typeInfo } from "@/lib/entryTypes";
import { countByType } from "@/lib/entries";
import { SECTION_GROUPS, WIKI_TOOLS } from "@/lib/sectionGroups";
import { getWikiMember } from "@/lib/session";
import { canReview } from "@/lib/wikiRoles";
import SectionsMenu, { type MenuGroup } from "./SectionsMenu";
import HeaderSearch from "./HeaderSearch";
import ThemeButton from "./ThemeButton";

export default async function WikiHeader() {
  const [member, counts] = await Promise.all([getWikiMember(), countByType()]);
  const menuGroups: MenuGroup[] = [
    ...SECTION_GROUPS.map((group) => ({
      label: group.label,
      items: group.types.map((type) => ({ href: `/${typeInfo(type).section}`, label: typeInfo(type).label, count: counts.get(type) ?? 0 })),
    })),
    { label: "Le wiki", items: WIKI_TOOLS },
  ];
  return (
    <header className="sticky top-0 z-[var(--z-index-nav)] border-b border-bb-nav-border bg-bb-nav-bg">
      <div className="mx-auto flex h-14 w-full max-w-[1760px] items-center gap-1 px-1 sm:gap-3 sm:px-3 lg:h-16 lg:px-6 xl:px-8">
        <SectionsMenu groups={menuGroups} />
        <Link
          href="/"
          aria-label="Règles FranceBB, accueil"
          className="inline-flex min-h-11 items-center gap-3 rounded-bb-sm font-bb-display text-[26px] leading-none no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bb-focus lg:text-[30px]"
        >
          <BrandName />
          <span aria-hidden="true" className="h-6 w-px bg-bb-nav-border" />
          <span className="font-bb-heading text-[0.95rem] text-bb-nav-text">Règles</span>
        </Link>
        <HeaderSearch />
        <Link href="/recherche" aria-label="Chercher une règle" className="ml-auto inline-flex size-11 items-center justify-center rounded-bb-md text-bb-nav-text lg:hidden">
          <Search size={20} aria-hidden="true" />
        </Link>
        <ThemeButton />
        {member ? (
          <div className="flex items-center gap-2">
            {canReview(member) && (
              <Link href="/relecture" className="inline-flex min-h-11 items-center px-2 font-bb-heading text-sm text-bb-nav-text no-underline hover:underline">
                Relecture
              </Link>
            )}
            <span className="max-w-32 truncate text-sm text-bb-nav-text max-lg:hidden">{member.name}</span>
          </div>
        ) : (
          <Button asChild variant="primary" size="tap">
            <Link href="/connexion">Connexion</Link>
          </Button>
        )}
      </div>
    </header>
  );
}

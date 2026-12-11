/**
 * Barre du haut du wiki : le nom « WikiFranceBB », la recherche (sur ordinateur ; sur téléphone, une
 * icône mène à la page de recherche) et le compte : « Connexion » pour un visiteur, sinon le pseudo. Le bouton « Changer de thème » ouvre le choix commun à tous les services. Sur téléphone, le
 * bouton « Rubriques » (à gauche) ouvre le tiroir des rubriques.
 */
import Link from "next/link";
import { Search } from "lucide-react";
import { BrandName, Button } from "@bbfrance/ui";
import { typeInfo } from "@/lib/entryTypes";
import { countByType, getSectionSettings } from "@/lib/entries";
import { WIKI_TOOLS } from "@/lib/sectionGroups";
import { homeGroups } from "@/lib/sections";
import { getWikiMember } from "@/lib/session";
import SectionsMenu, { type MenuGroup } from "./SectionsMenu";
import HeaderSearch from "./HeaderSearch";
import ThemeButton from "./ThemeButton";

export default async function WikiHeader() {
  const [member, counts, sections] = await Promise.all([getWikiMember(), countByType(), getSectionSettings()]);
  const menuGroups: MenuGroup[] = [
    ...homeGroups(sections).map((group) => ({
      label: group.label,
      items: group.sections.map((section) => ({ href: `/${typeInfo(section.type).section}`, label: section.name, count: counts.get(section.type) ?? 0 })),
    })),
    { label: "Le wiki", items: WIKI_TOOLS },
  ];
  return (
    <header className="sticky top-0 z-[var(--z-index-nav)] border-b border-bb-nav-border bg-bb-nav-bg">
      <div className="mx-auto flex h-14 w-full max-w-[1760px] items-center gap-1 px-1 sm:gap-3 sm:px-3 lg:h-16 lg:px-6 xl:px-8">
        <SectionsMenu groups={menuGroups} />
        <Link
          href="/"
          aria-label="WikiFranceBB, accueil"
          className="inline-flex min-h-11 items-center rounded-bb-sm font-bb-display text-[26px] leading-none no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bb-focus lg:text-[30px]"
        >
          {/* « WikiFranceBB » : WIKI dans le ton de la barre, puis le nom FranceBB commun à tous les services */}
          <span aria-hidden="true" className="text-bb-nav-text opacity-75">WIKI</span>
          <BrandName />
        </Link>
        <HeaderSearch />
        <Link href="/recherche" aria-label="Chercher une règle" className="ml-auto inline-flex size-11 items-center justify-center rounded-bb-md text-bb-nav-text lg:hidden">
          <Search size={20} aria-hidden="true" />
        </Link>
        <ThemeButton />
        {member ? (
          <div className="flex items-center gap-2">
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

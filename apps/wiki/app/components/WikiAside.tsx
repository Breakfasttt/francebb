/**
 * Colonne de gauche du wiki : l'action principale de l'écran s'il y en a une, puis (sur ordinateur) les rubriques en
 * trois groupes et les outils du wiki. Sur téléphone, rubriques et outils sont dans le tiroir de la barre du haut
 * (`SectionsMenu`) : seule l'action reste, sous le contenu.
 */
import Link from "next/link";
import type { ReactNode } from "react";
import { PanelLink, PanelTitle } from "@bbfrance/app-shell";
import type { EntryTypeName } from "@/lib/entryTypes";
import { WIKI_TOOLS } from "@/lib/sectionGroups";
import SectionNav from "./SectionNav";

/** `sections={false}` : la page montre déjà les rubriques (accueil), le panneau ne garde que les outils. */
export default function WikiAside({ action, active, sections = true }: { action?: ReactNode; active?: EntryTypeName; sections?: boolean }) {
  return (
    <>
      {action}
      <div className="flex flex-col gap-5 max-lg:hidden">
        {sections && <SectionNav active={active} />}
        <nav aria-labelledby="tools-title">
          <PanelTitle id="tools-title">Le wiki</PanelTitle>
          {WIKI_TOOLS.map((tool) => (
            <PanelLink key={tool.href} href={tool.href} linkComponent={Link}>{tool.label}</PanelLink>
          ))}
        </nav>
      </div>
    </>
  );
}

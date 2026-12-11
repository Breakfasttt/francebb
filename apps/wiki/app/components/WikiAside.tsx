/**
 * Colonne de gauche du wiki, sur toutes les pages (comme la colonne de navigation d'un wiki) : l'action principale de
 * l'écran s'il y en a une, les rubriques, puis les outils du wiki (modifications récentes, page au hasard,
 * relecture, aide pour contribuer).
 */
import Link from "next/link";
import type { ReactNode } from "react";
import { PanelLink, PanelTitle } from "@bbfrance/app-shell";
import type { EntryTypeName } from "@/lib/entryTypes";
import SectionNav from "./SectionNav";

export default function WikiAside({ action, active }: { action?: ReactNode; active?: EntryTypeName }) {
  return (
    <>
      {action}
      <SectionNav active={active} />
      <nav aria-labelledby="tools-title">
        <PanelTitle id="tools-title">Le wiki</PanelTitle>
        <PanelLink href="/modifications-recentes" linkComponent={Link}>Modifications récentes</PanelLink>
        <PanelLink href="/hasard" linkComponent={Link}>Page au hasard</PanelLink>
        <PanelLink href="/relecture" linkComponent={Link}>Propositions en attente</PanelLink>
        <PanelLink href="/contribuer" linkComponent={Link}>Contribuer</PanelLink>
      </nav>
    </>
  );
}

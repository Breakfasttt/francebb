/** Panneau gauche du wiki : les rubriques et leur nombre de pages, la rubrique ouverte marquée. */
import Link from "next/link";
import { PanelLink, PanelTitle } from "@bbfrance/app-shell";
import { ENTRY_TYPES, type EntryTypeName } from "@/lib/entryTypes";
import { countByType } from "@/lib/entries";

export default async function SectionNav({ active }: { active?: EntryTypeName }) {
  const counts = await countByType();
  return (
    <nav aria-labelledby="sections-title">
      <PanelTitle id="sections-title">Rubriques</PanelTitle>
      {ENTRY_TYPES.map((info) => (
        <PanelLink key={info.type} href={`/${info.section}`} active={info.type === active} count={counts.get(info.type) ?? 0} linkComponent={Link}>
          {info.label}
        </PanelLink>
      ))}
    </nav>
  );
}

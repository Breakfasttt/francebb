/** Panneau gauche du wiki (ordinateur) : les rubriques en trois groupes, leur nombre de pages, la rubrique ouverte marquée. */
import Link from "next/link";
import { PanelLink, PanelTitle } from "@bbfrance/app-shell";
import { typeInfo, type EntryTypeName } from "@/lib/entryTypes";
import { countByType } from "@/lib/entries";
import { SECTION_GROUPS } from "@/lib/sectionGroups";

export default async function SectionNav({ active }: { active?: EntryTypeName }) {
  const counts = await countByType();
  return (
    <>
      {SECTION_GROUPS.map((group, i) => (
        <nav key={group.label} aria-labelledby={`sections-${i}`}>
          <PanelTitle id={`sections-${i}`}>{group.label}</PanelTitle>
          {group.types.map((type) => {
            const info = typeInfo(type);
            return (
              <PanelLink key={type} href={`/${info.section}`} active={type === active} count={counts.get(type) ?? 0} linkComponent={Link}>
                {info.label}
              </PanelLink>
            );
          })}
        </nav>
      ))}
    </>
  );
}

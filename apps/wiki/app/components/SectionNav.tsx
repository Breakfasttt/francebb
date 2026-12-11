/**
 * Panneau gauche du wiki (ordinateur) : les rubriques par groupe, dans l'ordre réglé dans leur page (carte 230), avec
 * leur nombre de pages ; la rubrique ouverte est marquée. Une rubrique masquée de l'accueil reste ici.
 */
import Link from "next/link";
import { PanelLink, PanelTitle } from "@bbfrance/app-shell";
import { typeInfo, type EntryTypeName } from "@/lib/entryTypes";
import { countByType, getSectionSettings } from "@/lib/entries";
import { homeGroups } from "@/lib/sections";

export default async function SectionNav({ active }: { active?: EntryTypeName }) {
  const [counts, sections] = await Promise.all([countByType(), getSectionSettings()]);
  return (
    <>
      {homeGroups(sections).map((group, i) => (
        <nav key={group.label} aria-labelledby={`sections-${i}`}>
          <PanelTitle id={`sections-${i}`}>{group.label}</PanelTitle>
          {group.sections.map((section) => (
            <PanelLink key={section.type} href={`/${typeInfo(section.type).section}`} active={section.type === active} count={counts.get(section.type) ?? 0} linkComponent={Link}>
              {section.name}
            </PanelLink>
          ))}
        </nav>
      ))}
    </>
  );
}

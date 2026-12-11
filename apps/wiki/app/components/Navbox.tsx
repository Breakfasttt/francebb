/**
 * Boîte de navigation en bas d'une page, comme sur les wikis de jeux : toutes les pages de la même famille, en
 * lignes serrées, la page ouverte en gras. Compétences et traits par catégorie, joueurs de la même équipe, équipes
 * par palier, Star Players, ou les autres pages de la rubrique.
 */
import Link from "next/link";
import { SKILL_CATEGORIES, entryPath, typeInfo, type EntryTypeName } from "@/lib/entryTypes";
import type { IndexEntry } from "@/lib/entries";

type Group = { label: string; entries: IndexEntry[] };

/** Les groupes de la boîte pour une page donnée, ou null si la famille est trop petite pour en faire une. */
export function navboxGroups(type: EntryTypeName, slug: string, parentSlug: string | null, index: IndexEntry[]): { title: string; groups: Group[] } | null {
  const ofType = (t: EntryTypeName) => index.filter((entry) => entry.type === t);
  if (type === "SKILL" || type === "TRAIT") {
    const skills = ofType("SKILL");
    const groups = SKILL_CATEGORIES.map((category) => ({ label: category, entries: skills.filter((s) => s.fields.category === category) }));
    const other = skills.filter((s) => !SKILL_CATEGORIES.includes(String(s.fields.category)));
    if (other.length) groups.push({ label: "Autres", entries: other });
    groups.push({ label: "Traits", entries: ofType("TRAIT") });
    return { title: "Compétences et traits", groups: groups.filter((g) => g.entries.length) };
  }
  if (type === "POSITIONAL" && parentSlug) {
    const team = index.find((entry) => entry.slug === parentSlug);
    const players = index.filter((entry) => entry.parentSlug === parentSlug);
    return { title: team?.title ?? "Équipe", groups: [{ label: "Joueurs", entries: players }] };
  }
  if (type === "TEAM") {
    const teams = ofType("TEAM");
    const tiers = [...new Set(teams.map((t) => String(t.fields.tier ?? "—")))].sort();
    return { title: "Équipes", groups: tiers.map((tier) => ({ label: tier === "—" ? "Sans palier" : `Palier ${tier}`, entries: teams.filter((t) => String(t.fields.tier ?? "—") === tier) })) };
  }
  const same = ofType(type);
  if (same.length < 2) return null;
  return { title: typeInfo(type).label, groups: [{ label: typeInfo(type).label, entries: same }] };
}

export default function Navbox({ title, groups, current }: { title: string; groups: Group[]; current: string }) {
  return (
    <nav aria-label={`Navigation : ${title}`} className="overflow-hidden rounded-bb-md border border-bb-border bg-bb-surface">
      <h2 className="border-b border-bb-border bg-bb-surface-2 px-3 py-2 text-center font-bb-heading text-sm text-bb-text">{title}</h2>
      <table className="w-full table-fixed border-collapse text-sm max-sm:block">
        <tbody className="max-sm:block">
          {groups.map((group) => (
            <tr key={group.label} className="border-b border-bb-border last:border-b-0 max-sm:block">
              <th scope="row" className="w-36 bg-bb-surface-2 px-3 py-2 text-left align-top font-bb-heading text-xs text-bb-text-muted max-sm:block max-sm:w-full max-sm:py-1">{group.label}</th>
              <td className="px-3 py-2 leading-7 break-words max-sm:block">
                {group.entries.map((entry, index) => (
                  <span key={entry.slug}>
                    {index > 0 && <span aria-hidden="true" className="px-1 text-bb-text-muted">·</span>}
                    {entry.slug === current ? (
                      <strong className="text-bb-text">{entry.title}</strong>
                    ) : (
                      <Link href={entryPath(entry.type, entry.slug)} data-wiki-slug={entry.slug} className="text-bb-text hover:text-bb-accent-text">{entry.title}</Link>
                    )}
                  </span>
                ))}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </nav>
  );
}

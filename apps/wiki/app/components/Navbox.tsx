/**
 * Suite de la lecture, en bas d'une page :
 * - une règle : la page précédente et la suivante, dans l'ordre du livre (le livre se lit d'un bout à l'autre) ;
 * - un Star Player : les autres Star Players qui jouent pour les mêmes équipes ;
 * - une compétence ou un trait : les autres de sa catégorie ;
 * - un joueur : ses coéquipiers ; une équipe : les équipes de sa catégorie ;
 * - sinon, les autres pages de la rubrique, si elle est courte.
 * Des filets séparent les groupes ; les noms ne se coupent jamais en deux.
 */
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { entryPath, typeInfo, type EntryTypeName } from "@/lib/entryTypes";
import type { IndexEntry } from "@/lib/entries";

type Group = { label: string; entries: IndexEntry[] };
export type NavboxData =
  | { kind: "groups"; title: string; groups: Group[] }
  | { kind: "sequence"; previous: IndexEntry | null; next: IndexEntry | null };

const MAX_SAME_SECTION = 30;

/** Ce que la page propose en bas, ou null s'il n'y a rien d'utile à proposer. */
export function navboxGroups(type: EntryTypeName, slug: string, parentSlug: string | null, index: IndexEntry[]): NavboxData | null {
  const ofType = (t: EntryTypeName) => index.filter((entry) => entry.type === t);
  const current = index.find((entry) => entry.slug === slug);
  if (type === "RULE") {
    const rules = ofType("RULE");
    const at = rules.findIndex((entry) => entry.slug === slug);
    if (at < 0) return null;
    return { kind: "sequence", previous: rules[at - 1] ?? null, next: rules[at + 1] ?? null };
  }
  if (type === "STAR_PLAYER") {
    const teams = Array.isArray(current?.fields.playsFor) ? (current.fields.playsFor as unknown[]).map(String) : [];
    const stars = ofType("STAR_PLAYER").filter((entry) => entry.slug !== slug);
    const groups = teams
      .map((team) => ({ label: team, entries: stars.filter((star) => Array.isArray(star.fields.playsFor) && (star.fields.playsFor as unknown[]).map(String).includes(team)) }))
      .filter((group) => group.entries.length > 0);
    if (!groups.length) return null;
    return { kind: "groups", title: groups.length === 1 ? `Jouent aussi pour : ${groups[0].label}` : "Jouent aussi pour ces équipes", groups };
  }
  if (type === "SKILL" || type === "TRAIT") {
    const category = type === "SKILL" ? current?.fields.category : undefined;
    const same = type === "SKILL" ? ofType("SKILL").filter((entry) => entry.fields.category === category) : ofType("TRAIT");
    const label = type === "SKILL" ? `Compétences ${String(category ?? "")}`.trim() : "Traits";
    return same.length > 1 ? { kind: "groups", title: label, groups: [{ label, entries: same }] } : null;
  }
  if (type === "POSITIONAL" && parentSlug) {
    const team = index.find((entry) => entry.slug === parentSlug);
    const players = index.filter((entry) => entry.parentSlug === parentSlug);
    return { kind: "groups", title: team?.title ?? "Équipe", groups: [{ label: "Joueurs", entries: players }] };
  }
  if (type === "TEAM") {
    const tier = String(current?.fields.tier ?? "—");
    const teams = ofType("TEAM").filter((team) => String(team.fields.tier ?? "—") === tier);
    const label = tier === "—" ? "Équipes sans catégorie" : `Équipes de catégorie ${tier}`;
    return { kind: "groups", title: label, groups: [{ label, entries: teams }] };
  }
  const same = ofType(type);
  if (same.length < 2 || same.length > MAX_SAME_SECTION) return null;
  return { kind: "groups", title: typeInfo(type).label, groups: [{ label: typeInfo(type).label, entries: same }] };
}

function SequenceLink({ entry, direction }: { entry: IndexEntry; direction: "previous" | "next" }) {
  const Icon = direction === "previous" ? ArrowLeft : ArrowRight;
  return (
    <Link
      href={entryPath(entry.type, entry.slug)}
      data-wiki-slug={entry.slug}
      className={`flex min-h-14 flex-col justify-center gap-0.5 py-2 text-bb-text no-underline hover:text-bb-accent-text ${direction === "next" ? "items-end text-right sm:col-start-2" : ""}`}
    >
      <span className="inline-flex items-center gap-1 font-bb-heading text-xs text-bb-text-muted">
        {direction === "previous" && <Icon size={14} aria-hidden="true" />}
        {direction === "previous" ? "Précédent" : "Suivant"}
        {direction === "next" && <Icon size={14} aria-hidden="true" />}
      </span>
      <span className="font-semibold">{entry.title}</span>
    </Link>
  );
}

export default function Navbox({ data, current }: { data: NavboxData; current: string }) {
  if (data.kind === "sequence") {
    if (!data.previous && !data.next) return null;
    return (
      <nav aria-label="Suite de la lecture" className="grid gap-2 border-t border-bb-border pt-3 sm:grid-cols-2">
        {data.previous && <SequenceLink entry={data.previous} direction="previous" />}
        {data.next && <SequenceLink entry={data.next} direction="next" />}
      </nav>
    );
  }
  return (
    <nav aria-label={data.title} className="flex flex-col gap-2 border-t border-bb-border pt-3">
      <h2 className="font-bb-heading text-sm text-bb-text">{data.title}</h2>
      <dl className="flex flex-col divide-y divide-bb-border text-sm">
        {data.groups.map((group) => (
          <div key={group.label} className="grid gap-1 py-2 sm:grid-cols-[12rem_minmax(0,1fr)] sm:gap-4">
            {data.groups.length > 1 && <dt className="font-bb-heading text-xs text-bb-text-muted sm:pt-1">{group.label}</dt>}
            <dd className={`flex flex-wrap gap-x-4 leading-8 ${data.groups.length > 1 ? "" : "sm:col-span-2"}`}>
              {group.entries.map((entry, i) => (
                <span key={entry.slug} className="whitespace-nowrap">
                  {entry.slug === current ? (
                    <strong aria-current="page" className="text-bb-text">{entry.title}</strong>
                  ) : (
                    <Link href={entryPath(entry.type, entry.slug)} data-wiki-slug={entry.slug} className="text-bb-text hover:text-bb-accent-text">{entry.title}</Link>
                  )}
                </span>
              ))}
            </dd>
          </div>
        ))}
      </dl>
    </nav>
  );
}

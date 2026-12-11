/**
 * Accueil du wiki, en portails comme les wikis de jeux :
 * - en-tête : chiffres du wiki et recherche ;
 * - accès rapides vers les rubriques ;
 * - portails denses qui listent directement les pages (compétences par catégorie, équipes par palier, Star Players,
 *   déroulement du jeu, tableaux, Coups de Pouce, FAQ et NAF) ;
 * - vie du wiki : dernières modifications validées et propositions en attente.
 */
import Link from "next/link";
import type { ReactNode } from "react";
import { PageHeader, SiteLayout } from "@bbfrance/app-shell";
import { Button, Input } from "@bbfrance/ui";
import { ENTRY_TYPES, SKILL_CATEGORIES, entryPath, typeInfo, type EntryTypeName } from "@/lib/entryTypes";
import { getRecentChanges, getWikiIndex, getWikiStats, type IndexEntry } from "@/lib/entries";
import { getWikiMember } from "@/lib/session";
import { TYPE_ICONS } from "./components/typeIcons";
import WikiAside from "./components/WikiAside";

/** Liste serrée de liens, séparés par des points médians. */
function InlineLinks({ entries, limit }: { entries: IndexEntry[]; limit?: number }) {
  const shown = limit ? entries.slice(0, limit) : entries;
  if (shown.length === 0) return <span className="text-bb-text-muted">Pas encore de page.</span>;
  return (
    <>
      {shown.map((entry, index) => (
        <span key={entry.slug}>
          {index > 0 && <span aria-hidden="true" className="px-1 text-bb-text-muted">·</span>}
          <Link href={entryPath(entry.type, entry.slug)} data-wiki-slug={entry.slug} className="text-bb-text hover:text-bb-accent-text">{entry.title}</Link>
        </span>
      ))}
    </>
  );
}

/** Un portail : titre avec icône et lien « Tout voir », puis des groupes « libellé : pages ». */
function Portal({ type, title, rows }: { type: EntryTypeName; title?: string; rows: { label: string; content: ReactNode }[] }) {
  const Icon = TYPE_ICONS[type];
  const info = typeInfo(type);
  return (
    <section aria-labelledby={`portail-${info.section}`} className="flex flex-col gap-2 border-t-[3px] border-bb-accent-text pt-3">
      <div className="flex items-center gap-2">
        <Icon size={18} aria-hidden="true" className="text-bb-accent-text" />
        <h2 id={`portail-${info.section}`} className="flex-1 font-bb-heading text-bb-text">{title ?? info.label}</h2>
        <Link href={`/${info.section}`} className="inline-flex min-h-9 items-center text-sm text-bb-text-muted hover:text-bb-accent-text">Tout voir</Link>
      </div>
      <dl className="flex flex-col gap-2 text-sm leading-7">
        {rows.map((row) => (
          <div key={row.label}>
            <dt className="font-bb-heading text-xs text-bb-text-muted">{row.label}</dt>
            <dd>{row.content}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export default async function HomePage() {
  const [index, stats, recent, member] = await Promise.all([getWikiIndex(), getWikiStats(), getRecentChanges(8), getWikiMember()]);
  const of = (type: EntryTypeName) => index.filter((entry) => entry.type === type);
  const skills = of("SKILL");
  const teams = of("TEAM");
  const tiers = [...new Set(teams.map((t) => String(t.fields.tier ?? "—")))].sort();

  return (
    <SiteLayout
      header={
        <PageHeader
          title="Règles de Blood Bowl"
          subtitle="Le livre de 2025, la FAQ de Games Workshop et les recommandations de la NAF, un élément par page."
          backHref={null}
        />
      }
      aside={
        <WikiAside
          action={
            <Button asChild variant="primary" size="tap">
              <Link href={member ? "/nouvelle-page" : "/connexion?callbackUrl=/nouvelle-page"}>Proposer une page</Link>
            </Button>
          }
        />
      }
    >
      <div className="flex flex-col gap-4 rounded-bb-md border border-bb-border bg-bb-surface p-4">
        <p className="flex flex-wrap gap-x-6 gap-y-1 text-sm text-bb-text-muted tabular-nums">
          <span><strong className="font-bb-display text-xl text-bb-text">{stats.pages}</strong> pages</span>
          <span><strong className="font-bb-display text-xl text-bb-text">{stats.edits}</strong> modifications des membres</span>
          <span><strong className="font-bb-display text-xl text-bb-text">{stats.members}</strong> contributeurs</span>
          <span><strong className="font-bb-display text-xl text-bb-text">{stats.pending}</strong> en attente de relecture</span>
        </p>
        <form action="/recherche" role="search">
          <label htmlFor="home-search" className="sr-only">Chercher une règle</label>
          <Input id="home-search" name="q" type="search" placeholder="Chercher une règle, une compétence, un joueur…" />
        </form>
      </div>

      <nav aria-label="Accès rapides">
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-7">
          {ENTRY_TYPES.map((info) => {
            const Icon = TYPE_ICONS[info.type];
            return (
              <li key={info.type}>
                <Link href={`/${info.section}`} className="flex min-h-12 items-center gap-2 rounded-bb-md border border-bb-border bg-bb-surface px-3 py-2 text-sm font-semibold text-bb-text no-underline hover:border-bb-accent-text hover:text-bb-accent-text">
                  <Icon size={16} aria-hidden="true" className="shrink-0 text-bb-text-muted" />
                  <span className="min-w-0 truncate">{info.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="gap-8 lg:columns-2 2xl:columns-3 [&>section]:mb-6 [&>section]:break-inside-avoid">
        <Portal type="RULE" title="Le déroulement d'un match" rows={[{ label: "Règles du jeu", content: <InlineLinks entries={of("RULE")} /> }]} />
        <Portal
          type="SKILL"
          title="Compétences et traits"
          rows={[
            ...SKILL_CATEGORIES.map((category) => ({ label: category, content: <InlineLinks entries={skills.filter((s) => s.fields.category === category)} /> })),
            { label: "Traits", content: <InlineLinks entries={of("TRAIT")} /> },
          ]}
        />
        <Portal
          type="TEAM"
          rows={tiers.map((tier) => ({ label: tier === "—" ? "Sans catégorie (NAF)" : `Catégorie ${tier}`, content: <InlineLinks entries={teams.filter((t) => String(t.fields.tier ?? "—") === tier)} /> }))}
        />
        <Portal type="STAR_PLAYER" rows={[{ label: `${of("STAR_PLAYER").length} Star Players`, content: <InlineLinks entries={of("STAR_PLAYER")} /> }]} />
        <Portal
          type="PRAYER"
          title="Tableaux du match"
          rows={[
            { label: "Prières à Nuffle", content: <InlineLinks entries={of("PRAYER")} /> },
            { label: "Météo", content: <InlineLinks entries={of("WEATHER")} /> },
            { label: "Coup d'envoi", content: <InlineLinks entries={of("KICKOFF")} /> },
            { label: "Blessures", content: <InlineLinks entries={of("CASUALTY")} /> },
          ]}
        />
        <Portal
          type="INDUCEMENT"
          title="Avant le match"
          rows={[
            { label: "Coups de Pouce", content: <InlineLinks entries={of("INDUCEMENT")} /> },
            { label: "Règles spéciales d'équipe", content: <InlineLinks entries={of("SPECIAL_RULE")} /> },
          ]}
        />
        <Portal
          type="FAQ"
          title="FAQ et NAF"
          rows={[
            { label: "FAQ Games Workshop", content: <InlineLinks entries={of("FAQ")} limit={20} /> },
            { label: "Recommandations NAF", content: <InlineLinks entries={of("NAF")} limit={20} /> },
          ]}
        />
        <Portal
          type="KEYWORD"
          rows={[
            { label: "Postes", content: <InlineLinks entries={of("KEYWORD").filter((e) => e.fields.keywordKind === "Poste")} /> },
            { label: "Peuples", content: <InlineLinks entries={of("KEYWORD").filter((e) => e.fields.keywordKind !== "Poste")} /> },
          ]}
        />
        <Portal type="LORE" rows={[{ label: "Histoire et anecdotes", content: <InlineLinks entries={of("LORE")} /> }]} />
      </div>

      <section aria-labelledby="vie-du-wiki" className="flex flex-col gap-2 border-t border-bb-border pt-4">
        <div className="flex items-center gap-2">
          <h2 id="vie-du-wiki" className="flex-1 font-bb-heading text-bb-text">Dernières modifications</h2>
          <Link href="/modifications-recentes" className="inline-flex min-h-9 items-center text-sm text-bb-text-muted hover:text-bb-accent-text">Tout voir</Link>
        </div>
        <ul className="divide-y divide-bb-border text-sm">
          {recent.map((change) => (
            <li key={change.id} className="flex flex-wrap items-baseline gap-x-3 py-2">
              <Link href={entryPath(change.entry.type as EntryTypeName, change.entry.slug)} data-wiki-slug={change.entry.slug} className="font-semibold text-bb-text hover:text-bb-accent-text">{change.title}</Link>
              <span className="text-bb-text-muted">
                {change.author?.name ?? "saisie du livre"} · {change.reviewedAt?.toLocaleDateString("fr-FR")}
                {change.summary && change.author && ` · ${change.summary}`}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </SiteLayout>
  );
}

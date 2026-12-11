/**
 * Une rubrique (/competences, /equipes…) en tableau, comme les pages de liste des wikis : colonnes adaptées à la
 * rubrique (catégorie d'une compétence, caractéristiques et coût d'un joueur, palier et relance d'une équipe…).
 * Ordre du livre, puis par nom. Le tableau défile de côté sur téléphone.
 */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader, SiteLayout } from "@bbfrance/app-shell";
import { Button, EmptyState } from "@bbfrance/ui";
import { Fragment, type ReactNode } from "react";
import { entryPath, linkSlugCandidates, slugify, typeFromSection, type EntryTypeName } from "@/lib/entryTypes";
import { getWikiIndex, type IndexEntry } from "@/lib/entries";
import { getWikiMember } from "@/lib/session";
import WikiAside from "../components/WikiAside";
import Breadcrumb from "../components/Breadcrumb";

type Props = { params: Promise<{ section: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const info = typeFromSection((await params).section);
  return { title: info?.label ?? "Rubrique inconnue" };
}

type Column = { label: string; align?: "center" | "right"; value: (entry: IndexEntry, index: IndexEntry[]) => ReactNode };

/** Liste de noms (ligues, règles spéciales…) : chaque nom qui a sa page devient un lien, avec son aperçu. */
const linkedList = (key: string) => (entry: IndexEntry, all: IndexEntry[]) => {
  const values = entry.fields[key];
  if (!Array.isArray(values)) return "";
  return values.map(String).map((name, i) => {
    const target = all.find((item) => linkSlugCandidates(name).includes(item.slug));
    return (
      <Fragment key={name}>
        {i > 0 && ", "}
        {target ? <Link href={entryPath(target.type, target.slug)} data-wiki-slug={target.slug} className="text-bb-text underline decoration-bb-border underline-offset-4 hover:text-bb-accent-text">{name}</Link> : name}
      </Fragment>
    );
  });
};

/** Nombre de fiches d'un type qui portent ce mot-clé. */
const keywordCount = (type: EntryTypeName) => (entry: IndexEntry, all: IndexEntry[]) =>
  String(all.filter((item) => item.type === type && Array.isArray(item.fields.keywords) && (item.fields.keywords as unknown[]).some((k) => typeof k === "string" && slugify(k) === entry.slug)).length);

const text = (key: string) => (entry: IndexEntry) => (entry.fields[key] === undefined ? "" : Array.isArray(entry.fields[key]) ? (entry.fields[key] as string[]).join(", ") : String(entry.fields[key]));
const cost = (entry: IndexEntry) => (typeof entry.fields.cost === "number" ? `${entry.fields.cost.toLocaleString("fr-FR")} po` : "");
const flag = (key: string) => (entry: IndexEntry) => (entry.fields[key] === true ? "Oui" : entry.fields[key] === false ? "Non" : "");
const stats: Column[] = [
  { label: "M", align: "center", value: text("ma") },
  { label: "F", align: "center", value: text("st") },
  { label: "AG", align: "center", value: text("ag") },
  { label: "CP", align: "center", value: text("pa") },
  { label: "AR", align: "center", value: text("av") },
];

const COLUMNS: Partial<Record<EntryTypeName, Column[]>> = {
  SKILL: [{ label: "Catégorie", value: text("category") }, { label: "Élite", value: flag("elite") }],
  TEAM: [{ label: "Catégorie", align: "center", value: text("tier") }, { label: "Relance", align: "right", value: (e) => (typeof e.fields.rerollCost === "number" ? `${e.fields.rerollCost.toLocaleString("fr-FR")} po` : "") }, { label: "Apothicaire", value: flag("apothecary") }, { label: "Ligues", value: linkedList("leagues") }, { label: "Règles spéciales", value: linkedList("specialRules") }],
  POSITIONAL: [{ label: "Équipe", value: (e, all) => all.find((t) => t.slug === e.parentSlug)?.title ?? "" }, { label: "Nb", value: text("qty") }, ...stats, { label: "Coût", align: "right", value: cost }],
  STAR_PLAYER: [...stats, { label: "Coût", align: "right", value: cost }, { label: "Joue pour", value: linkedList("playsFor") }, { label: "Méga-star", value: (e) => (e.fields.megaStar === true ? "Oui" : "") }],
  KEYWORD: [{ label: "Sorte", value: text("keywordKind") }, { label: "Joueurs", align: "right", value: keywordCount("POSITIONAL") }, { label: "Star Players", align: "right", value: keywordCount("STAR_PLAYER") }],
  NAF: [{ label: "Type", value: text("nafKind") }, { label: "Section", value: text("nafSection") }, { label: "Pages du livre", value: text("bookPages") }],
  INDUCEMENT: [{ label: "Nombre", value: text("max") }, { label: "Coût", align: "right", value: cost }],
  PRAYER: [{ label: "Dé", align: "center", value: text("roll") }],
  WEATHER: [{ label: "Dés", align: "center", value: text("roll") }],
  KICKOFF: [{ label: "Dés", align: "center", value: text("roll") }],
  FAQ: [{ label: "Type", value: text("faqKind") }, { label: "Statut", value: text("faqStatus") }, { label: "Pages du livre", value: text("bookPages") }],
};

const alignClass = (align?: "center" | "right") => (align === "center" ? "text-center" : align === "right" ? "text-right" : "text-left");

export default async function SectionPage({ params }: Props) {
  const info = typeFromSection((await params).section);
  if (!info) notFound();
  const [index, member] = await Promise.all([getWikiIndex(), getWikiMember()]);
  const entries = index.filter((entry) => entry.type === info.type);
  const columns = COLUMNS[info.type] ?? [];
  const newHref = `/nouvelle-page?type=${info.type}`;
  return (
    <>
      <Breadcrumb items={[{ label: "Règles", href: "/" }]} />
      <SiteLayout
        header={<PageHeader title={info.label} subtitle={`${entries.length} page${entries.length > 1 ? "s" : ""} · ${info.description}`} backHref="/" className="lg:pt-2" />}
        aside={
          <WikiAside
            active={info.type}
            action={
              <Button asChild variant="primary" size="tap">
                <Link href={member ? newHref : `/connexion?callbackUrl=${encodeURIComponent(newHref)}`}>Proposer une page</Link>
              </Button>
            }
          />
        }
      >
        {entries.length === 0 ? (
          <EmptyState title="Pas encore de page dans cette rubrique">Les pages arrivent au fil de la saisie du livre.</EmptyState>
        ) : (
          <div className="overflow-x-auto rounded-bb-md border border-bb-border">
            <table className="w-full border-collapse text-sm tabular-nums">
              <thead className="bg-bb-surface-2 font-bb-heading text-xs text-bb-text-muted">
                <tr>
                  <th scope="col" className="px-3 py-2 text-left">Nom</th>
                  {columns.map((column) => (
                    <th key={column.label} scope="col" className={`px-3 py-2 ${alignClass(column.align)}`}>{column.label}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {entries.map((entry) => (
                  <tr key={entry.slug} className="border-t border-bb-border hover:bg-bb-surface-2">
                    <th scope="row" className="px-3 py-2 text-left font-semibold">
                      <Link href={entryPath(entry.type, entry.slug)} data-wiki-slug={entry.slug} className="inline-flex min-h-7 items-center text-bb-text hover:text-bb-accent-text">{entry.title}</Link>
                    </th>
                    {columns.map((column) => (
                      <td key={column.label} className={`px-3 py-2 text-bb-text ${alignClass(column.align)} ${column.align === "right" ? "whitespace-nowrap" : ""}`}>{column.value(entry, index)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SiteLayout>
    </>
  );
}

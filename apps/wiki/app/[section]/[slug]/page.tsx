/**
 * Page d'un élément de règle, organisée comme un article de wiki :
 * - fil d'Ariane, titre, fiche de résumé à droite sur ordinateur (en haut sur téléphone), sommaire numéroté ;
 * - sections : texte officiel (mot pour mot, avec sa source), précisions FAQ et NAF, joueurs d'une équipe, notes et
 *   exemples, conseils de jeu, voir aussi, historique des règles ; chaque section a son lien « Modifier » ;
 * - boîte de navigation de la famille de pages en bas.
 * Si un admin a masqué le texte de Games Workshop (demande de retrait), seule la référence de la page reste.
 */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { PageHeader, SiteLayout } from "@bbfrance/app-shell";
import { Button } from "@bbfrance/ui";
import { entryPath, typeFromSection, typeInfo, type EntryTypeName } from "@/lib/entryTypes";
import { getEntryPage, getWikiIndex, isGwContentHidden, linksForNames } from "@/lib/entries";
import type { EntryFieldValues } from "@/lib/entryFields";
import { getWikiMember } from "@/lib/session";
import AccessLetters from "../../components/AccessLetters";
import Breadcrumb from "../../components/Breadcrumb";
import Infobox from "../../components/Infobox";
import Navbox, { navboxGroups } from "../../components/Navbox";
import SourceLine from "../../components/SourceLine";
import TableOfContents, { type TocItem } from "../../components/TableOfContents";
import WikiAside from "../../components/WikiAside";
import WikiText from "../../components/WikiText";
import { hasFaqMarks } from "@/lib/wikiText";
import { reverseGroups } from "@/lib/reverseLinks";

type Props = { params: Promise<{ section: string; slug: string }> };

async function load(params: Props["params"]) {
  const { section, slug } = await params;
  const info = typeFromSection(section);
  if (!info) return null;
  return getEntryPage(info.type, slug);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const entry = await load(params);
  return { title: entry?.title ?? "Page introuvable" };
}

type Revision = NonNullable<NonNullable<Awaited<ReturnType<typeof getEntryPage>>>["currentRevision"]>;

function isGw(kind: string) {
  return kind === "GW_BOOK" || kind === "GW_FAQ";
}

/** Titre de section avec son lien « Modifier » (vers le bon champ du formulaire). */
function Section({ id, title, editHref, children }: { id: string; title: string; editHref?: string; children: ReactNode }) {
  return (
    <section aria-labelledby={`${id}-title`} id={id} className="flex scroll-mt-20 flex-col gap-3">
      <div className="flex items-baseline gap-3 border-b border-bb-border pb-1">
        <h2 id={`${id}-title`} className="flex-1 font-bb-heading text-lg text-bb-text">{title}</h2>
        {editHref && (
          <Link href={editHref} className="inline-flex min-h-9 items-center text-sm text-bb-text-muted hover:text-bb-accent-text">
            Modifier<span className="sr-only"> : {title}</span>
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

/**
 * Texte officiel, sa traduction, ou la mention du retrait si le texte de Games Workshop est masqué. Un texte officiel
 * en anglais (FAQ récente, NAF, Spike!) a une traduction : elle s'affiche en premier, l'anglais d'origine reste à
 * déplier dessous et fait foi.
 */
function OfficialText({ revision, gwHidden }: { revision: Revision; gwHidden: boolean }) {
  const hidden = gwHidden && isGw(revision.sourceKind);
  if (hidden) return <p className="text-bb-text-muted">Le texte de Games Workshop n&apos;est plus affiché ici. Reporte-toi à ton livre de règles.</p>;
  const legend = hasFaqMarks(revision.officialText) && (
    <p className="text-sm text-bb-text-muted">
      Passages surlignés : ajouts de la FAQ de Games Workshop. <span className="font-semibold">FAQ</span> : commentaire de conception ; <span className="font-semibold">Errata</span> : règle corrigée. Sans date, ils viennent de la FAQ de mai 2026, intégrée au livre ; datés (novembre 2026), ils traduisent une FAQ publiée en anglais seulement, et l&apos;historique en bas de page montre l&apos;avant et l&apos;après.
    </p>
  );
  if (revision.translation) {
    return (
      <div className="flex flex-col gap-2 border-l-[3px] border-bb-accent-text pl-4">
        <p className="text-xs font-semibold text-bb-text-muted">Traduction non officielle : le texte anglais d&apos;origine, dessous, fait foi.</p>
        <WikiText text={revision.translation} />
        <details>
          <summary className="min-h-11 cursor-pointer content-center text-sm font-semibold text-bb-text">Texte anglais d&apos;origine</summary>
          <div lang="en" className="flex flex-col gap-2">
            <WikiText text={revision.officialText} />
            {legend}
          </div>
        </details>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-2 border-l-[3px] border-bb-accent-text pl-4">
      <WikiText text={revision.officialText} />
      {legend}
    </div>
  );
}

const STAT_KEYS = ["ma", "st", "ag", "pa", "av"] as const;

export default async function EntryPage({ params }: Props) {
  const entry = await load(params);
  if (!entry || !entry.currentRevision) notFound();
  const revision = entry.currentRevision;
  const fieldValues = (revision.fields ?? {}) as EntryFieldValues;
  const childSkills = entry.children.flatMap((child) => {
    const skills = ((child.currentRevision?.fields ?? {}) as Record<string, unknown>).skills;
    return Array.isArray(skills) ? skills.map(String) : [];
  });
  const listedNames = [...Object.values(fieldValues).filter(Array.isArray).flat().map(String), ...childSkills];
  const [member, gwHidden, links, index] = await Promise.all([getWikiMember(), isGwContentHidden(), linksForNames(listedNames), getWikiIndex()]);
  const type = entry.type as EntryTypeName;
  const info = typeInfo(type);
  const path = entryPath(type, entry.slug);
  const editHref = member ? `${path}/modifier` : `/connexion?callbackUrl=${encodeURIComponent(`${path}/modifier`)}`;
  const editAt = (field: string) => (member ? `${path}/modifier#${field}` : editHref);
  const clarifications = entry.linksTo.filter((link) => link.kind === "CLARIFIES" && link.from.currentRevision);
  const mentions = entry.linksTo.filter((link) => link.kind === "MENTIONS");
  const parent = entry.parent ? { title: entry.parent.title, href: entryPath(entry.parent.type as EntryTypeName, entry.parent.slug) } : null;
  const navbox = navboxGroups(type, entry.slug, entry.parent?.slug ?? null, index);

  // Page d'une catégorie de compétences : la liste de ses compétences, tirée de la catégorie de chaque fiche
  const skillCategory = type === "RULE" && typeof fieldValues.skillCategory === "string" ? fieldValues.skillCategory : null;
  const categorySkills = skillCategory
    ? index
        .filter((item) => item.type === "SKILL" && String(item.fields.category ?? "").toLowerCase() === skillCategory.toLowerCase())
        .sort((a, b) => a.title.localeCompare(b.title, "fr"))
    : [];

  const toc: TocItem[] = [{ id: "texte-officiel", label: "Texte officiel" }];
  if (skillCategory) toc.push({ id: "competences-de-la-categorie", label: "Compétences de la catégorie" });
  const autoLists = reverseGroups(entry.slug, index);
  for (const group of autoLists) toc.push({ id: group.id, label: group.title.replace(/ \(\d+\)$/, "") });
  if (entry.children.length) toc.push({ id: "joueurs", label: type === "TEAM" ? "Joueurs" : "Pages liées" });
  if (revision.body) toc.push({ id: "notes", label: "Notes et exemples" });
  if (revision.tips) toc.push({ id: "conseils", label: "Conseils de jeu" });
  if (clarifications.length) toc.push({ id: "precisions", label: "Précisions FAQ et NAF" });
  if (mentions.length) toc.push({ id: "voir-aussi", label: "Voir aussi" });
  if (revision.history) toc.push({ id: "historique-regles", label: "Historique des règles" });

  const breadcrumb = [{ label: "Règles", href: "/" }, { label: info.label, href: `/${info.section}` }];
  if (parent) breadcrumb.push({ label: parent.title, href: parent.href });

  return (
    <>
      <Breadcrumb items={breadcrumb} />
      <SiteLayout
        header={<PageHeader title={entry.title} backHref={parent?.href ?? `/${info.section}`} className="lg:pt-2" />}
        aside={
          <WikiAside
            active={type}
            action={
              <div className="flex flex-col gap-2">
                <Button asChild variant="primary" size="tap">
                  <Link href={editHref}>Proposer une modification</Link>
                </Button>
                <Button asChild variant="secondary" size="tap">
                  <Link href={`${path}/historique`}>Historique de la page</Link>
                </Button>
                {entry._count.revisions > 0 && (
                  <p className="text-sm text-bb-text-muted">
                    {entry._count.revisions === 1 ? "1 proposition attend" : `${entry._count.revisions} propositions attendent`} sa relecture.
                  </p>
                )}
              </div>
            }
          />
        }
        asideOnMobile="bottom"
      >
        <div className="flex flex-col gap-6 lg:grid lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start lg:gap-8">
          <div className="lg:sticky lg:top-20 lg:order-2">
            <Infobox
              title={entry.title}
              type={type}
              fields={fieldValues}
              links={links}
              parent={parent}
              source={revision.officialText ? <SourceLine kind={revision.sourceKind} reference={revision.sourceRef} /> : undefined}
            />
          </div>

          <article className="flex min-w-0 flex-col gap-7 lg:order-1">
            <TableOfContents items={toc} />

            <Section id="texte-officiel" title="Texte officiel" editHref={editAt("champ-officialText")}>
              {revision.officialText ? (
                <>
                  <OfficialText revision={revision} gwHidden={gwHidden} />
                  {clarifications.length > 0 && (
                    <p className="text-sm text-bb-text-muted">
                      Précisé par {clarifications.length > 1 ? `${clarifications.length} entrées` : "une entrée"} de la FAQ ou de la NAF, en fin de page :{" "}
                      {clarifications.map(({ from }, index) => (
                        <a key={from.slug} href={`#precision-${from.slug}`} title={from.title} className="mr-1 text-bb-text underline decoration-bb-border underline-offset-4 hover:text-bb-accent-text">[{index + 1}]</a>
                      ))}
                    </p>
                  )}
                </>
              ) : (
                <p className="text-bb-text-muted">
                  Le texte officiel n&apos;a pas encore été saisi.{" "}
                  <Link href={editAt("champ-officialText")} className="text-bb-text underline underline-offset-4">Le recopier depuis le livre</Link>
                </p>
              )}
            </Section>

            {skillCategory && (
              <Section id="competences-de-la-categorie" title={`Compétences de la catégorie (${categorySkills.length})`}>
                {categorySkills.length === 0 ? (
                  <p className="text-bb-text-muted">Aucune compétence n&apos;a encore cette catégorie dans sa fiche.</p>
                ) : (
                  <ul className="grid gap-x-6 gap-y-1 sm:grid-cols-2 xl:grid-cols-3">
                    {categorySkills.map((skill) => (
                      <li key={skill.slug} className="py-1.5 leading-6">
                        <Link href={entryPath("SKILL", skill.slug)} data-wiki-slug={skill.slug} className="text-bb-text underline decoration-bb-border underline-offset-4 hover:text-bb-accent-text">{skill.title}</Link>
                        {skill.fields.elite === true && <span className="ml-2 text-xs text-bb-text-muted">élite</span>}
                        {skill.fields.mandatory === true && <span className="ml-2 text-xs text-bb-text-muted" title="Le joueur doit toujours l'utiliser s'il le peut">obligatoire</span>}
                      </li>
                    ))}
                  </ul>
                )}
              </Section>
            )}

            {autoLists.map((group) => {
              const byTeam = group.items.some((item) => item.detail);
              const teams = byTeam ? [...new Set(group.items.map((item) => item.detail ?? ""))] : [];
              const itemLink = (item: (typeof group.items)[number]) => (
                <Link href={entryPath(item.type, item.slug)} data-wiki-slug={item.slug} className="text-bb-text underline decoration-bb-border underline-offset-4 hover:text-bb-accent-text">{item.title}</Link>
              );
              return (
                <Section key={group.id} id={group.id} title={group.title}>
                  {byTeam ? (
                    <dl className="grid gap-x-4 gap-y-2 sm:grid-cols-[minmax(0,12rem)_1fr]">
                      {teams.map((team) => (
                        <div key={team} className="contents">
                          <dt className="font-bb-heading text-xs text-bb-text-muted sm:pt-1">{team || "Sans équipe"}</dt>
                          <dd className="max-sm:mb-1 leading-7">
                            {group.items.filter((item) => (item.detail ?? "") === team).map((item, i) => (
                              <span key={item.slug}>{i > 0 && ", "}{itemLink(item)}</span>
                            ))}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  ) : (
                    <ul className="grid gap-x-6 gap-y-1 sm:grid-cols-2 xl:grid-cols-3">
                      {group.items.map((item) => (
                        <li key={item.slug} className="py-1.5 leading-6">{itemLink(item)}</li>
                      ))}
                    </ul>
                  )}
                </Section>
              );
            })}

            {entry.children.length > 0 && (
              <Section id="joueurs" title={type === "TEAM" ? "Joueurs" : "Pages liées"}>
                <div className="overflow-x-auto rounded-bb-md border border-bb-border">
                  <table className="w-full min-w-[640px] border-collapse text-sm tabular-nums">
                    <thead className="bg-bb-surface-2 font-bb-heading text-xs text-bb-text-muted">
                      <tr>
                        <th scope="col" className="px-2 py-2 text-left">Nb</th>
                        <th scope="col" className="px-2 py-2 text-left">Joueur</th>
                        {["M", "F", "AG", "CP", "AR"].map((label) => (
                          <th key={label} scope="col" className="px-2 py-2 text-center">{label}</th>
                        ))}
                        <th scope="col" className="px-2 py-2 text-left">Compétences</th>
                        <th scope="col" className="px-2 py-2 text-left">Accès</th>
                        <th scope="col" className="px-2 py-2 text-right">Coût</th>
                      </tr>
                    </thead>
                    <tbody>
                      {entry.children.map((child) => {
                        const f = (child.currentRevision?.fields ?? {}) as Record<string, unknown>;
                        return (
                          <tr key={child.slug} className="border-t border-bb-border">
                            <td className="px-2 py-2 whitespace-nowrap text-bb-text-muted">{String(f.qty ?? "")}</td>
                            <td className="px-2 py-2 font-semibold">
                              <Link href={entryPath(child.type as EntryTypeName, child.slug)} data-wiki-slug={child.slug} className="text-bb-text hover:text-bb-accent-text">{child.title}</Link>
                            </td>
                            {STAT_KEYS.map((key) => (
                              <td key={key} className="px-2 py-2 text-center">{String(f[key] ?? "")}</td>
                            ))}
                            <td className="px-2 py-2">
                              {Array.isArray(f.skills) &&
                                f.skills.map(String).map((skill, index) => {
                                  const href = links.get(skill);
                                  return (
                                    <span key={skill}>
                                      {index > 0 && ", "}
                                      {href ? <Link href={href} data-wiki-slug={href.split("/").pop()} data-wiki-preview="tap" className="text-bb-text underline decoration-bb-border underline-offset-4 hover:text-bb-accent-text">{skill}</Link> : skill}
                                    </span>
                                  );
                                })}
                            </td>
                            <td className="px-2 py-2 whitespace-nowrap text-bb-text-muted">
                              {typeof f.primary === "string" ? <AccessLetters value={f.primary} /> : typeof f.secondary === "string" && <span title="Aucun accès principal">—</span>}
                              {typeof f.secondary === "string" && " / "}
                              {typeof f.secondary === "string" && <AccessLetters value={f.secondary} />}
                            </td>
                            <td className="px-2 py-2 text-right whitespace-nowrap">{typeof f.cost === "number" ? `${f.cost.toLocaleString("fr-FR")} po` : ""}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </Section>
            )}

            {revision.body && (
              <Section id="notes" title="Notes et exemples" editHref={editAt("champ-body")}>
                <WikiText text={revision.body} />
              </Section>
            )}

            {revision.tips && (
              <Section id="conseils" title="Conseils de jeu" editHref={editAt("champ-tips")}>
                <WikiText text={revision.tips} />
              </Section>
            )}

            {clarifications.length > 0 && (
              <Section id="precisions" title="Précisions FAQ et NAF">
                {clarifications.map(({ from }, index) => (
                  <div key={from.slug} id={`precision-${from.slug}`} className="flex scroll-mt-20 flex-col gap-2 rounded-bb-md border border-bb-border bg-bb-surface p-4">
                    <h3 className="font-bb-heading text-sm text-bb-text-muted">
                      <span className="text-bb-text">[{index + 1}]</span> {from.type === "NAF" ? "Recommandation NAF" : "FAQ Games Workshop"} ·{" "}
                      <Link href={entryPath(from.type as EntryTypeName, from.slug)} data-wiki-slug={from.slug} className="text-bb-text">{from.title}</Link>
                    </h3>
                    <OfficialText revision={from.currentRevision!} gwHidden={gwHidden} />
                    <SourceLine kind={from.currentRevision!.sourceKind} reference={from.currentRevision!.sourceRef} />
                  </div>
                ))}
              </Section>
            )}

            {mentions.length > 0 && (
              <Section id="voir-aussi" title="Voir aussi">
                <ul className="flex flex-wrap gap-x-4 gap-y-1">
                  {mentions.map(({ from }) => (
                    <li key={from.slug}>
                      <Link href={entryPath(from.type as EntryTypeName, from.slug)} data-wiki-slug={from.slug} className="inline-flex min-h-9 items-center text-bb-text underline decoration-bb-border underline-offset-4 hover:text-bb-accent-text">{from.title}</Link>
                    </li>
                  ))}
                </ul>
              </Section>
            )}

            {revision.history && (
              <Section id="historique-regles" title="Historique des règles" editHref={editAt("champ-history")}>
                <WikiText text={revision.history} />
              </Section>
            )}

            <p className="text-sm text-bb-text-muted">
              Version validée le {(revision.reviewedAt ?? revision.createdAt).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}
              {revision.author ? `, proposée par ${revision.author.name}` : ", issue de la saisie du livre"}.{" "}
              Il manque des conseils ou un historique ?{" "}
              <Link href={editHref} className="text-bb-text underline underline-offset-4">Complète la page</Link>.
            </p>
          </article>
        </div>

        {navbox && navbox.groups.length > 0 && <Navbox title={navbox.title} groups={navbox.groups} current={entry.slug} />}
      </SiteLayout>
    </>
  );
}

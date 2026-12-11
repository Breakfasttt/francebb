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
import { notFound, redirect } from "next/navigation";
import { Fragment, type ReactNode } from "react";
import { PageHeader, SiteLayout } from "@bbfrance/app-shell";
import { Button } from "@bbfrance/ui";
import { entryPath, typeFromSection, typeInfo, type EntryTypeName } from "@/lib/entryTypes";
import { getEntryPage, getExcerpts, getWikiIndex, isGwContentHidden, linksForNames } from "@/lib/entries";
import type { EntryFieldValues } from "@/lib/entryFields";
import { getWikiMember } from "@/lib/session";
import AccessLetters, { AccessNames } from "../../components/AccessLetters";
import Breadcrumb from "../../components/Breadcrumb";
import Infobox from "../../components/Infobox";
import Navbox, { navboxGroups } from "../../components/Navbox";
import { isGwImageUrl } from "@bbfrance/wiki-preview/images";
import SourceLine from "../../components/SourceLine";
import MobileTocBar from "../../components/MobileTocBar";
import { SideToc, shouldShowToc, type TocItem } from "../../components/TableOfContents";
import WikiAside from "../../components/WikiAside";
import WikiImage from "../../components/WikiImage";
import WikiText from "../../components/WikiText";
import { extractHeadings, hasFaqMarks, mentionsBookFigure, splitLede } from "@/lib/wikiText";
import { playsForTeam } from "@/lib/playsFor";
import { inducementAccess } from "@/lib/inducements";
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
      <div className="flex flex-col gap-2 border-l-2 border-bb-border pl-4">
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
  const { lede, rest } = splitLede(revision.officialText);
  const figures = mentionsBookFigure(revision.officialText) && (
    <p className="text-sm text-bb-text-muted">
      Les schémas et les icônes du livre ne sont pas repris ici{revision.sourceRef && !/^https:/.test(revision.sourceRef) ? ` : reporte-toi au livre, ${revision.sourceRef}` : ""}.
    </p>
  );
  return (
    <div className="flex flex-col gap-2 border-l-2 border-bb-border pl-4">
      {lede && (
        <>
          {/* Sur téléphone, le chapeau d'ambiance se replie : la règle commence dans le premier écran */}
          <details className="lg:hidden">
            <summary className="min-h-11 cursor-pointer content-center text-sm font-semibold text-bb-text">Lire l&apos;introduction</summary>
            <WikiText text={`[i]${lede}[/i]`} />
          </details>
          <div className="max-lg:hidden">
            <WikiText text={`[i]${lede}[/i]`} />
          </div>
        </>
      )}
      <WikiText text={rest} />
      {figures}
      {legend}
    </div>
  );
}

const STAT_KEYS = ["ma", "st", "ag", "pa", "av"] as const;
const STAT_LABELS = ["M", "F", "AG", "CP", "AR"];
const STAT_NAMES = ["Mouvement", "Force", "Agilité", "Capacité de Passe", "Armure"];

export default async function EntryPage({ params }: Props) {
  const entry = await load(params);
  if (!entry || !entry.currentRevision) notFound();
  // La page d'une rubrique se lit sur la rubrique elle-même (introduction et liste) ; on y va directement
  if (entry.type === "SECTION") redirect(`/${entry.slug.replace(/^rubrique-/, "")}`);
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
  // Star Players qu'une équipe peut recruter : d'après ses ligues et ses règles spéciales (« Favoris de Nurgle »…)
  const teamAffiliations = type === "TEAM" ? [...(Array.isArray(fieldValues.leagues) ? fieldValues.leagues : []), ...(Array.isArray(fieldValues.specialRules) ? fieldValues.specialRules : [])].map(String) : [];
  const availableStars = teamAffiliations.length
    ? index.filter((item) => item.type === "STAR_PLAYER" && Array.isArray(item.fields.playsFor) && playsForTeam((item.fields.playsFor as unknown[]).map(String), teamAffiliations))
    : [];
  // Coups de Pouce qu'une équipe peut acheter (champ « Accessible à » de chaque Coup de Pouce)
  const availableInducements = type === "TEAM"
    ? index
        .filter((item) => item.type === "INDUCEMENT")
        .map((item) => ({
          item,
          access: inducementAccess(typeof item.fields.access === "string" ? item.fields.access : undefined, {
            specialRules: Array.isArray(fieldValues.specialRules) ? fieldValues.specialRules.map(String) : [],
            apothecary: fieldValues.apothecary === true,
          }),
        }))
        .filter(({ access }) => access.available)
        .map(({ item, access }) => {
          // « 0-3 (0-6 pour les équipes avec …) » : le nombre dans sa colonne, la parenthèse avec les précisions
          const rawMax = typeof item.fields.max === "string" ? item.fields.max : "";
          const max = rawMax.replace(/\s*\(.*\)\s*$/, "");
          const maxNote = rawMax.match(/\((.*)\)\s*$/)?.[1];
          return { item, access, max, notes: [access.note, maxNote].filter((note): note is string => Boolean(note)) };
        })
    : [];

  // Page d'une catégorie de compétences : la liste de ses compétences, tirée de la catégorie de chaque fiche
  const skillCategory = type === "RULE" && typeof fieldValues.skillCategory === "string" ? fieldValues.skillCategory : null;
  const categorySkills = skillCategory
    ? index
        .filter((item) => item.type === "SKILL" && String(item.fields.category ?? "").toLowerCase() === skillCategory.toLowerCase())
        .sort((a, b) => a.title.localeCompare(b.title, "fr"))
    : [];

  // Intertitres du texte affiché en premier (la traduction s'il y en a une), pour le sommaire
  const officialShown = !(gwHidden && isGw(revision.sourceKind));
  const headings = officialShown ? extractHeadings(revision.translation || revision.officialText) : [];
  // Joueur (positionnel) : son profil se lit dans la page (le livre n'a pas de texte à part pour un poste)
  const isPlayer = type === "POSITIONAL" || type === "STAR_PLAYER";
  const playerSkills = isPlayer && Array.isArray(fieldValues.skills) ? fieldValues.skills.map(String) : [];
  const skillSlugs = playerSkills.map((skill) => links.get(skill)?.split("/").pop()).filter((slug): slug is string => Boolean(slug));
  const skillExcerpts = isPlayer ? await getExcerpts(skillSlugs, gwHidden) : new Map<string, string>();
  const showOfficial = Boolean(revision.officialText) || !isPlayer;
  const toc: TocItem[] = [];
  if (isPlayer) toc.push({ id: "profil", label: "Profil" });
  if (showOfficial) toc.push({ id: "texte-officiel", label: "Texte officiel", children: headings });
  if (skillCategory) toc.push({ id: "competences-de-la-categorie", label: "Compétences de la catégorie" });
  const autoLists = reverseGroups(entry.slug, index);
  for (const group of autoLists) toc.push({ id: group.id, label: group.title.replace(/ \(\d+\)$/, "") });
  if (entry.children.length) toc.push({ id: "joueurs", label: type === "TEAM" ? "Joueurs" : "Pages liées" });
  if (availableStars.length) toc.push({ id: "star-players-disponibles", label: "Star Players disponibles" });
  if (availableInducements.length) toc.push({ id: "coups-de-pouce-disponibles", label: "Coups de Pouce disponibles" });
  if (revision.body) toc.push({ id: "notes", label: "Notes et exemples" });
  if (revision.tips) toc.push({ id: "conseils", label: "Conseils de jeu" });
  if (clarifications.length) toc.push({ id: "precisions", label: "Précisions FAQ et NAF" });
  if (mentions.length) toc.push({ id: "voir-aussi", label: "Voir aussi" });
  if (revision.history) toc.push({ id: "historique-regles", label: "Historique des règles" });

  const showToc = shouldShowToc(toc);
  // L'encadré ne sert que s'il apporte quelque chose : image, page parente ou champs ; sinon la source passe sous le titre
  const image = typeof fieldValues.image === "string" && !(gwHidden && isGwImageUrl(fieldValues.image)) ? fieldValues.image : null;
  const hasInfo = Boolean(image || parent || Object.entries(fieldValues).some(([key, value]) => !key.startsWith("image") && value !== undefined && value !== "" && !(Array.isArray(value) && value.length === 0)));
  const source = revision.officialText ? <SourceLine kind={revision.sourceKind} reference={revision.sourceRef} /> : undefined;
  const mentionGroups = [...new Set(mentions.map(({ from }) => from.type as EntryTypeName))].map((mentionType) => ({
    label: typeInfo(mentionType).label,
    items: mentions.filter(({ from }) => from.type === mentionType).map(({ from }) => from),
  }));

  const breadcrumb = [{ label: "Règles", href: "/" }, { label: info.label, href: `/${info.section}` }];
  if (parent) breadcrumb.push({ label: parent.title, href: parent.href });

  return (
    <>
      <Breadcrumb items={breadcrumb} />
      <SiteLayout
        header={<PageHeader title={entry.title} backHref={null} className="px-0 lg:px-0 lg:pt-2 xl:px-0" />}
        aside={
          <WikiAside
            active={type}
            action={
              <div className="flex flex-col gap-2">
                <Button asChild variant="secondary" size="tap">
                  <Link href={editHref}>Modifier la page</Link>
                </Button>
                <Link href={`${path}/historique`} className="inline-flex min-h-11 items-center text-sm text-bb-text underline decoration-bb-border underline-offset-4 hover:text-bb-accent-text">
                  Historique de la page
                </Link>
              </div>
            }
          />
        }
        asideOnMobile="bottom"
      >
        <div className={`flex flex-col gap-6 lg:grid lg:items-start lg:gap-10 ${hasInfo || showToc ? "lg:grid-cols-[minmax(0,1fr)_300px]" : ""}`}>
          {(hasInfo || showToc) && (
            <div className="flex flex-col gap-6 lg:order-2 lg:self-stretch">
              {hasInfo && isPlayer && <div className="max-lg:hidden"><Infobox title={entry.title} type={type} fields={fieldValues} hideGwImages={gwHidden} links={links} parent={parent} source={source} /></div>}
              {hasInfo && !isPlayer && <Infobox title={entry.title} type={type} fields={fieldValues} hideGwImages={gwHidden} links={links} parent={parent} source={source} />}
              {showToc && <SideToc items={toc} />}
            </div>
          )}

          <article className="flex min-w-0 flex-col gap-7 lg:order-1">
            {!hasInfo && source}
            {showToc && <MobileTocBar items={toc} />}

            {isPlayer && (
              <Section id="profil" title="Profil" editHref={editAt("champ-fields")}>
                <div className="overflow-x-auto rounded-bb-md border border-bb-border">
                  <table className="w-full border-collapse text-center tabular-nums">
                    <thead className="bg-bb-surface-2 font-bb-heading text-xs text-bb-text-muted">
                      <tr>
                        {typeof fieldValues.qty === "string" && <th scope="col" className="px-2 py-2">Nombre</th>}
                        {STAT_LABELS.map((label, i) => (
                          <th key={label} scope="col" className="px-2 py-2"><abbr title={STAT_NAMES[i]} className="no-underline">{label}</abbr></th>
                        ))}
                        {typeof fieldValues.cost === "number" && <th scope="col" className="px-2 py-2">Coût</th>}
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        {typeof fieldValues.qty === "string" && <td className="px-2 py-3 text-bb-text">{fieldValues.qty}</td>}
                        {STAT_KEYS.map((key) => (
                          <td key={key} className="px-2 py-3 font-bb-display text-2xl text-bb-text">{String(fieldValues[key] ?? "")}</td>
                        ))}
                        {typeof fieldValues.cost === "number" && <td className="px-2 py-3 whitespace-nowrap text-bb-text">{fieldValues.cost.toLocaleString("fr-FR")} po</td>}
                      </tr>
                    </tbody>
                  </table>
                </div>
                <p className="text-xs text-bb-text-muted">M Mouvement · F Force · AG Agilité · CP Capacité de Passe · AR Armure</p>

                {playerSkills.length > 0 && (
                  <div className="flex flex-col gap-2">
                    <h3 className="font-bb-heading text-sm text-bb-text-muted">Compétences et traits</h3>
                    <dl className="flex flex-col divide-y divide-bb-border border-y border-bb-border">
                      {playerSkills.map((skill) => {
                        const href = links.get(skill);
                        const slug = href?.split("/").pop();
                        const excerpt = slug ? skillExcerpts.get(slug) : undefined;
                        return (
                          <div key={skill} className="flex flex-col gap-0.5 py-2.5">
                            <dt className="font-semibold text-bb-text">
                              {href ? <Link href={href} data-wiki-slug={slug} className="underline decoration-bb-border underline-offset-4 hover:text-bb-accent-text">{skill}</Link> : skill}
                            </dt>
                            {excerpt && <dd className="text-sm leading-relaxed text-bb-text-muted">{excerpt}</dd>}
                          </div>
                        );
                      })}
                    </dl>
                  </div>
                )}

                {(typeof fieldValues.primary === "string" || typeof fieldValues.secondary === "string" || parent || Array.isArray(fieldValues.keywords) || Array.isArray(fieldValues.playsFor)) && (
                  <dl className="grid gap-x-4 gap-y-1 text-sm sm:grid-cols-[10rem_minmax(0,1fr)]">
                    {parent && (
                      <>
                        <dt className="font-bb-heading text-xs text-bb-text-muted sm:pt-0.5">Équipe</dt>
                        <dd><Link href={parent.href} data-wiki-slug={parent.href.split("/").pop()} className="text-bb-text underline decoration-bb-border underline-offset-4 hover:text-bb-accent-text">{parent.title}</Link></dd>
                      </>
                    )}
                    {(["playsFor", "keywords"] as const).map((key) =>
                      Array.isArray(fieldValues[key]) && (fieldValues[key] as string[]).length > 0 ? (
                        <Fragment key={key}>
                          <dt className="font-bb-heading text-xs text-bb-text-muted sm:pt-0.5">{key === "playsFor" ? "Joue pour" : "Mots-clés"}</dt>
                          <dd className="text-bb-text">
                            {(fieldValues[key] as string[]).map((name, i) => {
                              const href = links.get(name);
                              return (
                                <span key={name}>
                                  {i > 0 && ", "}
                                  {href ? <Link href={href} data-wiki-slug={href.split("/").pop()} className="underline decoration-bb-border underline-offset-4 hover:text-bb-accent-text">{name}</Link> : name}
                                </span>
                              );
                            })}
                          </dd>
                        </Fragment>
                      ) : null
                    )}
                    {typeof fieldValues.primary === "string" && (
                      <>
                        <dt className="font-bb-heading text-xs text-bb-text-muted sm:pt-0.5">Accès principal</dt>
                        <dd className="text-bb-text"><AccessNames value={fieldValues.primary} /></dd>
                      </>
                    )}
                    {typeof fieldValues.secondary === "string" && (
                      <>
                        <dt className="font-bb-heading text-xs text-bb-text-muted sm:pt-0.5">Accès secondaire</dt>
                        <dd className="text-bb-text"><AccessNames value={fieldValues.secondary} /></dd>
                      </>
                    )}
                  </dl>
                )}
              </Section>
            )}

            {showOfficial && (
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
            )}

            {image && (
              <WikiImage
                src={image}
                alt={typeof fieldValues.imageCaption === "string" ? fieldValues.imageCaption : `Image : ${entry.title}`}
                caption={typeof fieldValues.imageCaption === "string" ? fieldValues.imageCaption : undefined}
                source={typeof fieldValues.imageSource === "string" ? fieldValues.imageSource : undefined}
                className="border-y border-bb-border py-3 lg:hidden"
              />
            )}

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
                <ul className="flex flex-col divide-y divide-bb-border border-y border-bb-border lg:hidden">
                  {entry.children.map((child) => {
                    const f = (child.currentRevision?.fields ?? {}) as Record<string, unknown>;
                    const skills = Array.isArray(f.skills) ? f.skills.map(String) : [];
                    return (
                      <li key={child.slug} className="flex flex-col gap-1 py-2.5">
                        <div className="flex items-baseline gap-3">
                          <Link href={entryPath(child.type as EntryTypeName, child.slug)} data-wiki-slug={child.slug} className="flex-1 font-semibold text-bb-text hover:text-bb-accent-text">{child.title}</Link>
                          {typeof f.cost === "number" && <span className="shrink-0 text-sm tabular-nums text-bb-text">{f.cost.toLocaleString("fr-FR")} po</span>}
                        </div>
                        <p className="flex flex-wrap gap-x-3 text-sm tabular-nums text-bb-text">
                          {f.qty !== undefined && <span className="text-bb-text-muted">{String(f.qty)}</span>}
                          {STAT_KEYS.map((key, i) => (
                            <span key={key}><abbr title={STAT_NAMES[i]} className="text-xs text-bb-text-muted no-underline">{STAT_LABELS[i]}</abbr> {String(f[key] ?? "")}</span>
                          ))}
                          {(typeof f.primary === "string" || typeof f.secondary === "string") && (
                            <span className="text-bb-text-muted">
                              {typeof f.primary === "string" && <AccessLetters value={f.primary} />}
                              {typeof f.secondary === "string" && <> / <AccessLetters value={f.secondary} /></>}
                            </span>
                          )}
                        </p>
                        {skills.length > 0 && (
                          <p className="text-sm leading-6">
                            {skills.map((skill, index) => {
                              const href = links.get(skill);
                              return (
                                <span key={skill}>
                                  {index > 0 && ", "}
                                  {href ? <Link href={href} data-wiki-slug={href.split("/").pop()} data-wiki-preview="tap" className="text-bb-text underline decoration-bb-border underline-offset-4 hover:text-bb-accent-text">{skill}</Link> : skill}
                                </span>
                              );
                            })}
                          </p>
                        )}
                      </li>
                    );
                  })}
                </ul>
                <div className="overflow-x-auto rounded-bb-md border border-bb-border max-lg:hidden">
                  <table className="w-full min-w-[640px] border-collapse text-sm tabular-nums">
                    <thead className="bg-bb-surface-2 font-bb-heading text-xs text-bb-text-muted">
                      <tr>
                        <th scope="col" className="px-2 py-2 text-left">Nb</th>
                        <th scope="col" className="px-2 py-2 text-left">Joueur</th>
                        {STAT_LABELS.map((label, i) => (
                          <th key={label} scope="col" className="px-2 py-2 text-center"><abbr title={STAT_NAMES[i]} className="no-underline">{label}</abbr></th>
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

            {availableStars.length > 0 && (
              <Section id="star-players-disponibles" title={`Star Players disponibles (${availableStars.length})`}>
                <ul className="flex flex-col divide-y divide-bb-border border-y border-bb-border lg:hidden">
                  {availableStars.map((star) => (
                    <li key={star.slug} className="flex flex-col gap-1 py-2.5">
                      <div className="flex items-baseline gap-3">
                        <Link href={entryPath("STAR_PLAYER", star.slug)} data-wiki-slug={star.slug} className="flex-1 font-semibold text-bb-text hover:text-bb-accent-text">{star.title}</Link>
                        {typeof star.fields.cost === "number" && <span className="shrink-0 text-sm tabular-nums text-bb-text">{star.fields.cost.toLocaleString("fr-FR")} po</span>}
                      </div>
                      <p className="flex flex-wrap gap-x-3 text-sm tabular-nums text-bb-text">
                        {STAT_KEYS.map((key, i) => (
                          <span key={key}><abbr title={STAT_NAMES[i]} className="text-xs text-bb-text-muted no-underline">{STAT_LABELS[i]}</abbr> {String(star.fields[key] ?? "")}</span>
                        ))}
                      </p>
                    </li>
                  ))}
                </ul>
                <div className="overflow-x-auto rounded-bb-md border border-bb-border max-lg:hidden">
                  <table className="w-full border-collapse text-sm tabular-nums">
                    <thead className="bg-bb-surface-2 font-bb-heading text-xs text-bb-text-muted">
                      <tr>
                        <th scope="col" className="px-3 py-2 text-left">Star Player</th>
                        {STAT_LABELS.map((label, i) => (
                          <th key={label} scope="col" className="px-2 py-2 text-center"><abbr title={STAT_NAMES[i]} className="no-underline">{label}</abbr></th>
                        ))}
                        <th scope="col" className="px-3 py-2 text-left">Règle spéciale</th>
                        <th scope="col" className="px-3 py-2 text-right">Coût</th>
                      </tr>
                    </thead>
                    <tbody>
                      {availableStars.map((star) => (
                        <tr key={star.slug} className="border-t border-bb-border">
                          <th scope="row" className="px-3 py-2 text-left font-semibold">
                            <Link href={entryPath("STAR_PLAYER", star.slug)} data-wiki-slug={star.slug} className="text-bb-text hover:text-bb-accent-text">{star.title}</Link>
                          </th>
                          {STAT_KEYS.map((key) => (
                            <td key={key} className="px-2 py-2 text-center">{String(star.fields[key] ?? "")}</td>
                          ))}
                          <td className="px-3 py-2 text-bb-text-muted">{typeof star.fields.specialRule === "string" ? star.fields.specialRule : ""}</td>
                          <td className="px-3 py-2 text-right whitespace-nowrap">{typeof star.fields.cost === "number" ? `${star.fields.cost.toLocaleString("fr-FR")} po` : ""}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="text-sm text-bb-text-muted">
                  D&apos;après sa ligue et ses règles spéciales{teamAffiliations.length ? ` (${teamAffiliations.join(", ")})` : ""}, Star Players « toute équipe » compris.
                </p>
              </Section>
            )}

            {availableInducements.length > 0 && (
              <Section id="coups-de-pouce-disponibles" title={`Coups de Pouce disponibles (${availableInducements.length})`}>
                <ul className="flex flex-col divide-y divide-bb-border border-y border-bb-border lg:hidden">
                  {availableInducements.map(({ item, max, notes }) => (
                    <li key={item.slug} className="flex flex-col gap-1 py-2.5">
                      <div className="flex items-baseline gap-3">
                        <Link href={entryPath("INDUCEMENT", item.slug)} data-wiki-slug={item.slug} className="flex-1 font-semibold text-bb-text hover:text-bb-accent-text">{item.title}</Link>
                        {typeof item.fields.cost === "number" && <span className="shrink-0 text-sm tabular-nums text-bb-text">{item.fields.cost.toLocaleString("fr-FR")} po</span>}
                      </div>
                      <p className="flex flex-wrap gap-x-3 text-sm text-bb-text">
                        {max && <span><span className="text-bb-text-muted">Nombre</span> <span className="tabular-nums">{max}</span></span>}
                        {notes.map((note) => <span key={note} className="text-bb-text-muted">{note}</span>)}
                      </p>
                    </li>
                  ))}
                </ul>
                <div className="overflow-x-auto rounded-bb-md border border-bb-border max-lg:hidden">
                  <table className="w-full border-collapse text-sm">
                    <thead className="bg-bb-surface-2 font-bb-heading text-xs text-bb-text-muted">
                      <tr>
                        <th scope="col" className="px-3 py-2 text-left">Coup de Pouce</th>
                        <th scope="col" className="px-3 py-2 text-center">Nombre</th>
                        <th scope="col" className="px-3 py-2 text-right">Coût</th>
                        <th scope="col" className="px-3 py-2 text-left">Précision</th>
                      </tr>
                    </thead>
                    <tbody>
                      {availableInducements.map(({ item, max, notes }) => (
                        <tr key={item.slug} className="border-t border-bb-border">
                          <th scope="row" className="px-3 py-2 text-left font-semibold">
                            <Link href={entryPath("INDUCEMENT", item.slug)} data-wiki-slug={item.slug} className="whitespace-nowrap text-bb-text hover:text-bb-accent-text">{item.title}</Link>
                          </th>
                          <td className="px-3 py-2 text-center tabular-nums whitespace-nowrap">{max}</td>
                          <td className="px-3 py-2 text-right tabular-nums whitespace-nowrap">{typeof item.fields.cost === "number" ? `${item.fields.cost.toLocaleString("fr-FR")} po` : <span className="text-bb-text-muted">—</span>}</td>
                          <td className="px-3 py-2 text-bb-text-muted">{notes.join(" ; ")}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="text-sm text-bb-text-muted">D&apos;après le champ « Accessible à » de chaque Coup de Pouce ; ceux des ligues à thème du Spike! n&apos;y figurent pas.</p>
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
                <dl className="flex flex-col divide-y divide-bb-border text-sm">
                  {mentionGroups.map((group) => (
                    <div key={group.label} className="grid gap-1 py-2 sm:grid-cols-[10rem_minmax(0,1fr)] sm:gap-4">
                      <dt className="font-bb-heading text-xs text-bb-text-muted sm:pt-1.5">{group.label}</dt>
                      <dd className="flex flex-wrap gap-x-4 leading-8">
                        {group.items.map((from, i) => (
                          <span key={from.slug} className="whitespace-nowrap">
                                      <Link href={entryPath(from.type as EntryTypeName, from.slug)} data-wiki-slug={from.slug} className="text-bb-text underline decoration-bb-border underline-offset-4 hover:text-bb-accent-text">{from.title}</Link>
                          </span>
                        ))}
                      </dd>
                    </div>
                  ))}
                </dl>
              </Section>
            )}

            {revision.history && (
              <Section id="historique-regles" title="Historique des règles" editHref={editAt("champ-history")}>
                <WikiText text={revision.history} />
              </Section>
            )}

            <p className="text-sm text-pretty text-bb-text-muted">
              Version validée le {(revision.reviewedAt ?? revision.createdAt).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}
              {revision.author ? `, proposée par ${revision.author.name}` : ", issue de la saisie du livre"}.
            </p>
          </article>
        </div>

        {navbox && <Navbox data={navbox} current={entry.slug} />}
      </SiteLayout>
    </>
  );
}

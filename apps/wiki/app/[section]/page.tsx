/**
 * Une rubrique d'origine (/competences, /equipes…) : sa page et la liste de ses pages, voir components/RubricView.
 */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader, SiteLayout } from "@bbfrance/app-shell";
import { sectionEntrySlug, typeFromSection, viewPath } from "@/lib/entryTypes";
import { getRubrics } from "@/lib/entries";
import RubricView, { rubricTitle } from "../components/RubricView";
import Breadcrumb from "../components/Breadcrumb";
import WikiAside from "../components/WikiAside";

type Props = { params: Promise<{ section: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const info = typeFromSection((await params).section);
  if (!info) return { title: "Rubrique inconnue" };
  if (info.type === "SECTION") return { title: "Toutes les rubriques" };
  return { title: await rubricTitle(sectionEntrySlug(info.type), info) };
}

export default async function SectionPage({ params, searchParams }: Props) {
  const info = typeFromSection((await params).section);
  if (!info) notFound();
  if (info.type === "SECTION") return <AllRubrics />;
  return <RubricView slug={sectionEntrySlug(info.type)} builtin={info} basePath={`/${info.section}`} query={await searchParams} />;
}

/** /rubriques : toutes les rubriques, celles d'origine puis celles créées par les membres (carte 232). */
async function AllRubrics() {
  const rubrics = await getRubrics();
  const groups = [
    { title: "Rubriques du livre", items: rubrics.filter((rubric) => rubric.type) },
    { title: "Rubriques des membres", items: rubrics.filter((rubric) => !rubric.type) },
  ].filter((group) => group.items.length > 0);
  return (
    <>
      <Breadcrumb items={[{ label: "Règles", href: "/" }]} />
      <SiteLayout header={<PageHeader title="Toutes les rubriques" subtitle={`${rubrics.length} rubriques`} backHref={null} className="px-0 lg:px-0 lg:pt-2 xl:px-0" />} aside={<WikiAside />}>
        {groups.map((group) => (
          <section key={group.title} aria-label={group.title} className="flex flex-col gap-3">
            <h2 className="border-b border-bb-border pb-1 font-bb-heading text-lg text-bb-text">{group.title}</h2>
            <ul className="grid gap-x-6 gap-y-1 sm:grid-cols-2 xl:grid-cols-3">
              {group.items.map((rubric) => (
                <li key={rubric.slug} className="py-1.5 leading-6">
                  <Link href={viewPath("SECTION", rubric.slug)} className="text-bb-text underline decoration-bb-border underline-offset-4 hover:text-bb-accent-text">{rubric.title}</Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </SiteLayout>
    </>
  );
}

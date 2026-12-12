/**
 * Créer une page, publiée tout de suite ; la rubrique peut être imposée par ?type=SKILL (ou ?type=SECTION pour une
 * nouvelle rubrique), et ?rubrique=<nom> range d'avance la page dans une rubrique créée par un membre (carte 232).
 */
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PageHeader, SiteLayout } from "@bbfrance/app-shell";
import { ENTRY_TYPES, SECTION_INFO, type EntryTypeName } from "@/lib/entryTypes";
import { getWikiMember } from "@/lib/session";
import { publishNewEntry } from "@/app/actions";
import RevisionForm from "@/app/components/RevisionForm";

export const metadata: Metadata = { title: "Créer une page" };

type Props = { searchParams: Promise<{ type?: string; rubrique?: string }> };

export default async function NewEntryPage({ searchParams }: Props) {
  const { type: requested, rubrique } = await searchParams;
  const info = [...ENTRY_TYPES, SECTION_INFO].find((entry) => entry.type === requested) ?? null;
  const inRubric = typeof rubrique === "string" ? rubrique.trim().slice(0, 200) : "";
  const query = new URLSearchParams();
  if (info) query.set("type", info.type);
  if (inRubric) query.set("rubrique", inRubric);
  if (!(await getWikiMember())) redirect(`/connexion?callbackUrl=${encodeURIComponent(`/nouvelle-page${query.size ? `?${query}` : ""}`)}`);
  return (
    <SiteLayout header={<PageHeader title={info?.type === "SECTION" ? "Nouvelle rubrique" : info ? `Nouvelle page : ${info.singular}` : "Créer une page"} backHref={info && info.type !== "SECTION" ? `/${info.section}` : "/"} className="px-0 lg:px-0 xl:px-0" />}>
      <RevisionForm
        type={(info?.type as EntryTypeName | undefined) ?? null}
        defaults={{ title: "", officialText: "", sourceKind: "GW_BOOK", sourceRef: "", translation: "", body: "", tips: "", history: "", fields: inRubric ? { rubriques: [inRubric] } : {} }}
        submitLabel="Publier la page"
        isNew
        cancelHref={info && info.type !== "SECTION" ? `/${info.section}` : "/"}
        submit={publishNewEntry}
      />
    </SiteLayout>
  );
}

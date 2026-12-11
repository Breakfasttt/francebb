/** Proposer une nouvelle page ; la rubrique peut être imposée par ?type=SKILL. */
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PageHeader, SiteLayout } from "@bbfrance/app-shell";
import { ENTRY_TYPES, type EntryTypeName } from "@/lib/entryTypes";
import { getWikiMember } from "@/lib/session";
import { proposeNewEntry } from "@/app/actions";
import RevisionForm from "@/app/components/RevisionForm";

export const metadata: Metadata = { title: "Proposer une page" };

type Props = { searchParams: Promise<{ type?: string }> };

export default async function NewEntryPage({ searchParams }: Props) {
  const requested = (await searchParams).type;
  const info = ENTRY_TYPES.find((entry) => entry.type === requested) ?? null;
  if (!(await getWikiMember())) redirect(`/connexion?callbackUrl=${encodeURIComponent(`/nouvelle-page${info ? `?type=${info.type}` : ""}`)}`);
  return (
    <SiteLayout header={<PageHeader title={info ? `Nouvelle page : ${info.singular}` : "Proposer une page"} backHref={info ? `/${info.section}` : "/"} className="px-0 lg:px-0 xl:px-0" />}>
      <RevisionForm
        type={(info?.type as EntryTypeName | undefined) ?? null}
        defaults={{ title: "", officialText: "", sourceKind: "GW_BOOK", sourceRef: "", translation: "", body: "", tips: "", history: "", fields: {} }}
        submitLabel="Proposer la page"
        isNew
        cancelHref={info ? `/${info.section}` : "/"}
        submit={proposeNewEntry}
      />
    </SiteLayout>
  );
}

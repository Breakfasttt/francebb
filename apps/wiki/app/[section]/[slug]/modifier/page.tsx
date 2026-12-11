/** Modifier une page : le formulaire part de la version courante ; la modification est publiée tout de suite. */
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { PageHeader, SiteLayout } from "@bbfrance/app-shell";
import { entryPath, typeFromSection, type EntryTypeName } from "@/lib/entryTypes";
import { getEntryForEdit } from "@/lib/entries";
import type { EntryFieldValues } from "@/lib/entryFields";
import { getWikiMember } from "@/lib/session";
import { publishEdit } from "@/app/actions";
import RevisionForm from "@/app/components/RevisionForm";

type Props = { params: Promise<{ section: string; slug: string }> };

export const metadata: Metadata = { title: "Modifier la page" };

export default async function EditPage({ params }: Props) {
  const { section, slug } = await params;
  const info = typeFromSection(section);
  if (!info) notFound();
  const entry = await getEntryForEdit(info.type, slug);
  if (!entry) notFound();
  const path = entryPath(entry.type as EntryTypeName, entry.slug);
  if (!(await getWikiMember())) redirect(`/connexion?callbackUrl=${encodeURIComponent(`${path}/modifier`)}`);
  const current = entry.currentRevision;
  return (
    <SiteLayout header={<PageHeader title="Modifier la page" subtitle={entry.title} backHref={path} className="px-0 lg:px-0 xl:px-0" />}>
      <RevisionForm
        type={entry.type as EntryTypeName}
        defaults={{
          title: current?.title ?? entry.title,
          officialText: current?.officialText ?? "",
          sourceKind: current?.sourceKind ?? "GW_BOOK",
          sourceRef: current?.sourceRef ?? "",
          translation: current?.translation ?? "",
          body: current?.body ?? "",
          tips: current?.tips ?? "",
          history: current?.history ?? "",
          fields: (current?.fields ?? {}) as EntryFieldValues,
        }}
        submitLabel="Publier"
        cancelHref={path}
        baseRevisionId={entry.currentRevision?.id ?? null}
        submit={publishEdit.bind(null, entry.id)}
      />
    </SiteLayout>
  );
}

/** /fiche/<slug> : cible des liens [wiki=slug] ; redirige vers la page dans sa rubrique. */
import { notFound, redirect } from "next/navigation";
import { entryPath, type EntryTypeName } from "@/lib/entryTypes";
import { findEntryType } from "@/lib/entries";

export default async function FicheRedirect({ params }: { params: Promise<{ slug: string }> }) {
  const entry = await findEntryType((await params).slug);
  if (!entry) notFound();
  redirect(entryPath(entry.type as EntryTypeName, entry.slug));
}

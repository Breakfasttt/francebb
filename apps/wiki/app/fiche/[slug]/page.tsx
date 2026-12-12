/** /fiche/<slug> : cible des liens [wiki=slug] ; redirige vers la page dans sa rubrique, ou vers ce qu'un renvoi vise. */
import { notFound, redirect } from "next/navigation";
import { resolveEntryPath } from "@/lib/entries";

export default async function FicheRedirect({ params }: { params: Promise<{ slug: string }> }) {
  const path = await resolveEntryPath((await params).slug);
  if (!path) notFound();
  redirect(path);
}

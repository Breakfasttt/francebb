/** Ancienne adresse d'une proposition (carte 229) : une version se consulte désormais sous /version/<id>. */
import { redirect } from "next/navigation";

export default async function OldRevisionPage({ params }: { params: Promise<{ id: string }> }) {
  redirect(`/version/${(await params).id}`);
}

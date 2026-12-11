/** Page au hasard : redirige vers une page publiée tirée au sort. */
import { redirect } from "next/navigation";
import { entryPath, type EntryTypeName } from "@/lib/entryTypes";
import { getRandomEntry } from "@/lib/entries";

export const dynamic = "force-dynamic";

export default async function RandomPage() {
  const entry = await getRandomEntry();
  redirect(entry ? entryPath(entry.type as EntryTypeName, entry.slug) : "/");
}

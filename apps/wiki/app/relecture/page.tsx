/** Ancienne file de relecture (carte 229) : depuis la carte 230 tout est publié tout de suite, on suit les dernières modifications. */
import { redirect } from "next/navigation";

export default function ReviewQueuePage() {
  redirect("/modifications-recentes");
}

"use client";
/**
 * Champ de recherche du wiki dans une page (accueil sur téléphone, page introuvable). Sans `defaultValue`, une page
 * introuvable reprend le dernier morceau de son adresse (« poussees-a-la-chaine » → « poussees a la chaine »).
 */
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Search } from "lucide-react";
import { Input } from "@bbfrance/ui";

export default function SearchBox({ id, fromPath = false, className }: { id: string; fromPath?: boolean; className?: string }) {
  const pathname = usePathname();
  const guess = fromPath ? decodeURIComponent(pathname.split("/").filter(Boolean).pop() ?? "").replace(/-+/g, " ").slice(0, 80) : "";
  return (
    <div className={className}>
      <form action="/recherche" role="search" className="relative">
        <label htmlFor={id} className="sr-only">Chercher une règle</label>
        <Search size={20} aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-bb-text-muted" />
        <Input id={id} name="q" type="search" defaultValue={guess} placeholder="Chercher une règle, une équipe, un joueur…" className="h-12 border-bb-text-muted/50 bg-bb-surface pl-10" />
      </form>
      {guess.length >= 2 && (
        <Link href={`/recherche?q=${encodeURIComponent(guess)}`} className="mt-2 inline-flex min-h-11 items-center text-bb-text underline decoration-bb-border underline-offset-4 hover:text-bb-accent-text">
          Voir les pages qui parlent de « {guess} »
        </Link>
      )}
    </div>
  );
}

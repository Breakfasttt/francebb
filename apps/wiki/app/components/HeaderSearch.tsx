"use client";
/**
 * Recherche de la barre du haut (ordinateur). Masquée sur la page Recherche, qui a déjà son propre champ : deux
 * champs de recherche l'un sous l'autre prêteraient à confusion.
 */
import { usePathname } from "next/navigation";
import { Search } from "lucide-react";
import { Input } from "@bbfrance/ui";

export default function HeaderSearch() {
  const pathname = usePathname();
  if (pathname === "/recherche") return <div className="ml-auto hidden lg:block" />;
  return (
    <form action="/recherche" role="search" className="relative ml-auto hidden w-full max-w-md lg:block">
      <label htmlFor="header-search" className="sr-only">Chercher une règle</label>
      <Search size={18} aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-bb-text-muted" />
      <Input id="header-search" name="q" type="search" placeholder="Chercher une règle, une compétence…" className="h-10 bg-bb-surface pl-10" />
    </form>
  );
}

"use client";
/**
 * Filtres et tri d'une liste de rubrique : un champ « Nom », selon la rubrique des menus (ligue, catégorie, équipe)
 * et un menu « Trier par ». Tout est écrit dans l'adresse (`?nom=…&ligue=…&tri=cout&ordre=desc`), pour qu'un lien
 * partagé ou un retour arrière retrouve la même liste. Un menu s'applique tout de suite, le nom après une courte
 * pause de frappe ; « Tout afficher » enlève les filtres.
 * Sur téléphone, l'ensemble est replié derrière une ligne « Filtres et tri » (avec le nombre de réglages actifs), pour
 * que la liste commence dans le premier écran ; sur ordinateur, il reste ouvert au-dessus du tableau.
 */
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ChevronDown, SlidersHorizontal } from "lucide-react";
import { Button, Input, Label, Select, cn } from "@bbfrance/ui";

export type ListFilter = { param: string; label: string; options: { value: string; label: string }[] };
export type ListSort = { value: string; label: string };

export default function ListFilters({ filters, sorts, namePlaceholder, shown, total }: { filters: ListFilter[]; sorts: ListSort[]; namePlaceholder: string; shown: number; total: number }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [name, setName] = useState(searchParams.get("nom") ?? "");
  const [open, setOpen] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const activeFilters = (searchParams.get("nom") ? 1 : 0) + filters.filter((filter) => searchParams.get(filter.param)).length;
  const sortValue = searchParams.get("tri") ? `${searchParams.get("tri")}:${searchParams.get("ordre") === "desc" ? "desc" : "asc"}` : "";
  const settings = activeFilters + (sortValue ? 1 : 0);

  const apply = (changes: Record<string, string>) => {
    const next = new URLSearchParams(searchParams.toString());
    for (const [param, value] of Object.entries(changes)) {
      if (value) next.set(param, value);
      else next.delete(param);
    }
    const query = next.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const typeName = (value: string) => {
    setName(value);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => apply({ nom: value.trim() }), 300);
  };

  const changeSort = (value: string) => {
    const [tri, ordre] = value.split(":");
    apply({ tri: tri ?? "", ordre: ordre === "desc" ? "desc" : "" });
  };

  const resetHref = (() => {
    const next = new URLSearchParams();
    for (const key of ["tri", "ordre"]) {
      const value = searchParams.get(key);
      if (value) next.set(key, value);
    }
    const query = next.toString();
    return query ? `${pathname}?${query}` : pathname;
  })();

  return (
    <div className="flex flex-col gap-2">
      <Button
        type="button"
        variant="quiet"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-controls="filtres-liste"
        className="flex h-auto min-h-11 w-full items-center justify-start gap-2 rounded-none border-y border-bb-border px-0 font-bb-heading text-sm text-bb-text hover:bg-transparent lg:hidden"
      >
        <SlidersHorizontal size={18} aria-hidden="true" className="text-bb-text-muted" />
        <span className="flex-1 text-left">Filtres et tri</span>
        {settings > 0 && <span className="text-xs text-bb-text-muted tabular-nums">{settings} actif{settings > 1 ? "s" : ""}</span>}
        <ChevronDown size={18} aria-hidden="true" className={cn("text-bb-text-muted transition-transform motion-reduce:transition-none", open && "rotate-180")} />
      </Button>
      <div id="filtres-liste" className={cn("flex-wrap items-end gap-3 lg:flex", open ? "flex" : "hidden")}>
        <div className="flex min-w-48 flex-1 flex-col gap-1 sm:max-w-72 sm:flex-none">
          <Label htmlFor="filtre-nom">Nom</Label>
          <Input id="filtre-nom" type="search" value={name} onChange={(event) => typeName(event.target.value)} placeholder={namePlaceholder} autoComplete="off" className="border-bb-text-muted/50 bg-bb-surface" />
        </div>
        {filters.map((filter) => (
          <div key={filter.param} className="flex min-w-48 flex-1 flex-col gap-1 sm:max-w-72 sm:flex-none">
            <Label htmlFor={`filtre-${filter.param}`}>{filter.label}</Label>
            <Select id={`filtre-${filter.param}`} value={searchParams.get(filter.param) ?? ""} onChange={(event) => apply({ [filter.param]: event.target.value })}>
              <option value="">Toutes</option>
              {filter.options.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </Select>
          </div>
        ))}
        {sorts.length > 0 && (
          <div className="flex min-w-48 flex-1 flex-col gap-1 sm:max-w-72 sm:flex-none">
            <Label htmlFor="filtre-tri">Trier par</Label>
            <Select id="filtre-tri" value={sortValue} onChange={(event) => changeSort(event.target.value)}>
              <option value="">Ordre du livre</option>
              {sorts.flatMap((sort) => [
                <option key={`${sort.value}:asc`} value={`${sort.value}:asc`}>{sort.label}, croissant</option>,
                <option key={`${sort.value}:desc`} value={`${sort.value}:desc`}>{sort.label}, décroissant</option>,
              ])}
            </Select>
          </div>
        )}
      </div>
      {activeFilters > 0 && (
        <p className="flex flex-wrap items-center gap-x-4 text-sm text-bb-text-muted" aria-live="polite">
          <span>{shown} sur {total}</span>
          <Link href={resetHref} scroll={false} onClick={() => setName("")} className="inline-flex min-h-11 items-center text-bb-text underline underline-offset-4">Tout afficher</Link>
        </p>
      )}
    </div>
  );
}

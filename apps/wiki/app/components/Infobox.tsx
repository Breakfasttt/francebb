/**
 * Fiche de résumé d'une page, à droite sur ordinateur (en haut sur téléphone), comme l'encadré des wikis : nom,
 * rubrique, caractéristiques, champs, page parente et source.
 */
import Link from "next/link";
import type { ReactNode } from "react";
import type { EntryFieldValues } from "@/lib/entryFields";
import { typeInfo, type EntryTypeName } from "@/lib/entryTypes";
import EntryFields from "./EntryFields";

export default function Infobox({ title, type, fields, links, parent, source }: {
  title: string;
  type: EntryTypeName;
  fields: EntryFieldValues;
  links: Map<string, string>;
  parent?: { title: string; href: string } | null;
  source?: ReactNode;
}) {
  return (
    <aside aria-label={`Fiche : ${title}`} className="overflow-hidden rounded-bb-md border border-bb-border bg-bb-surface text-sm">
      <div className="border-b border-bb-border bg-bb-surface-2 px-3 py-2 text-center">
        <p className="font-bb-heading text-bb-text">{title}</p>
        <p className="text-xs text-bb-text-muted">{typeInfo(type).singular}</p>
      </div>
      {typeof fields.image === "string" && (
        <figure className="border-b border-bb-border bg-bb-surface-2 p-3">
          {/* eslint-disable-next-line @next/next/no-img-element -- image ImgBB, le wiki n'héberge rien */}
          <img src={fields.image} alt={typeof fields.imageCaption === "string" ? fields.imageCaption : `Image : ${title}`} loading="lazy" className="mx-auto max-h-72 w-auto rounded-bb-sm object-contain" />
          {typeof fields.imageCaption === "string" && <figcaption className="mt-2 text-center text-xs text-bb-text-muted">{fields.imageCaption}</figcaption>}
        </figure>
      )}
      <div className="flex flex-col gap-3 p-3">
        {parent && (
          <p>
            <span className="font-bb-heading text-xs text-bb-text-muted">Équipe</span>{" "}
            <Link href={parent.href} data-wiki-slug={parent.href.split("/").pop()} className="text-bb-text underline decoration-bb-border underline-offset-4 hover:text-bb-accent-text">{parent.title}</Link>
          </p>
        )}
        <EntryFields type={type} fields={fields} links={links} compact />
        {source && <div className="border-t border-bb-border pt-2 text-xs text-bb-text-muted [overflow-wrap:anywhere]">{source}</div>}
      </div>
    </aside>
  );
}

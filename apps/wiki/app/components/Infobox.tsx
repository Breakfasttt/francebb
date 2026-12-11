/**
 * Fiche de résumé d'une page, à droite sur ordinateur (en haut sur téléphone), comme l'encadré des wikis : nom,
 * rubrique, caractéristiques, champs, page parente et source. Sur téléphone, l'image n'y est pas : la page la montre
 * après le texte officiel, pour que la règle soit lisible dès l'ouverture.
 */
import Link from "next/link";
import type { ReactNode } from "react";
import type { EntryFieldValues } from "@/lib/entryFields";
import { typeInfo, type EntryTypeName } from "@/lib/entryTypes";
import { isGwImageUrl } from "@bbfrance/wiki-preview/images";
import EntryFields from "./EntryFields";
import WikiImage from "./WikiImage";

export default function Infobox({ title, type, fields, links, parent, source, hideGwImages = false }: {
  title: string;
  type: EntryTypeName;
  fields: EntryFieldValues;
  links: Map<string, string>;
  parent?: { title: string; href: string } | null;
  source?: ReactNode;
  /** Réglage qui masque le contenu de Games Workshop : ses images aussi */
  hideGwImages?: boolean;
}) {
  return (
    <aside aria-label={`Fiche : ${title}`} className="overflow-hidden rounded-bb-md border border-bb-border bg-bb-surface text-sm">
      <div className="border-b border-bb-border bg-bb-surface-2 px-3 py-2 text-center">
        {/* Sur téléphone, le titre de la page est juste au-dessus : l'encadré ne le répète pas */}
        <p className="font-bb-heading text-bb-text max-lg:hidden">{title}</p>
        <p className="text-xs text-bb-text-muted">{typeInfo(type).singular.charAt(0).toLocaleUpperCase("fr") + typeInfo(type).singular.slice(1)}</p>
      </div>
      {typeof fields.image === "string" && !(hideGwImages && isGwImageUrl(fields.image)) && (
        <WikiImage
          src={fields.image}
          alt={typeof fields.imageCaption === "string" ? fields.imageCaption : `Image : ${title}`}
          caption={typeof fields.imageCaption === "string" ? fields.imageCaption : undefined}
          source={typeof fields.imageSource === "string" ? fields.imageSource : undefined}
          className="border-b border-bb-border bg-bb-surface-2 p-3 max-lg:hidden"
        />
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

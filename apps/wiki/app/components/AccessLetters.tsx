/**
 * Lettres d'accès aux compétences d'un joueur (« F, G », « A ») : chaque lettre mène à la page de sa catégorie
 * (Compétences de Force, Générales…), avec l'aperçu au survol et au toucher. Le nom complet est lu par les lecteurs
 * d'écran et montré en info-bulle.
 */
import Link from "next/link";
import { Fragment } from "react";
import { accessCategories, entryPath } from "@/lib/entryTypes";

export default function AccessLetters({ value }: { value: string }) {
  const items = accessCategories(value);
  return (
    <>
      {items.map((item, index) => (
        <Fragment key={`${item.text}-${index}`}>
          {index > 0 && ", "}
          {item.page ? (
            <Link
              href={entryPath("RULE", item.page.slug)}
              data-wiki-slug={item.page.slug}
              data-wiki-preview="tap"
              title={item.page.title}
              aria-label={item.page.title}
              className="text-bb-text underline decoration-bb-border underline-offset-4 hover:text-bb-accent-text"
            >
              {item.text}
            </Link>
          ) : (
            item.text
          )}
        </Fragment>
      ))}
    </>
  );
}

/** Les mêmes catégories en toutes lettres (« Force, Générales »), pour la partie Profil d'un joueur. */
export function AccessNames({ value }: { value: string }) {
  const items = accessCategories(value);
  return (
    <>
      {items.map((item, index) => (
        <Fragment key={`${item.text}-${index}`}>
          {index > 0 && ", "}
          {item.page ? (
            <Link href={entryPath("RULE", item.page.slug)} data-wiki-slug={item.page.slug} className="text-bb-text underline decoration-bb-border underline-offset-4 hover:text-bb-accent-text">
              {item.page.title}
            </Link>
          ) : (
            item.text
          )}
        </Fragment>
      ))}
    </>
  );
}

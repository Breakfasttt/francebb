/**
 * Liens entre pages du wiki (carte 229). Dans un texte, `[wiki=esquive]Esquive[/wiki]` (ou `[wiki]esquive[/wiki]`)
 * renvoie vers la page « esquive » : le moteur BBCode partagé (@bbfrance/bbcode) en fait un lien vers /fiche/<slug>,
 * qui redirige vers la bonne rubrique, avec l'aperçu de la page au survol. Ce fichier relève les pages citées.
 *
 * Ajouts de la FAQ (le livre les signale par la couleur et l'italique) : `[faq]…[/faq]` pour un commentaire de
 * conception (en rose dans le livre), `[errata]…[/errata]` pour une correction de la règle (en italique dans le
 * livre). Ils deviennent un passage surligné ([mark] du BBCode partagé) suivi de la mention « FAQ » ou « Errata ».
 * Ce fichier n'importe que entryTypes.ts, pour être testé seul (tests/unit/wikiText.test.mjs).
 */
import { SLUG_PATTERN } from "./entryTypes";

const WIKI_TAG = /\[wiki(?:=([a-z0-9-]{1,80}))?\]([\s\S]*?)\[\/wiki\]/gi;

/** Adresses des pages citées par un texte, sans doublon. */
export function extractWikiSlugs(text: string): string[] {
  const slugs = new Set<string>();
  for (const match of text.matchAll(WIKI_TAG)) {
    const target = (match[1] ?? match[2]).trim().toLowerCase();
    if (SLUG_PATTERN.test(target)) slugs.add(target);
  }
  return [...slugs];
}

const FAQ_TAG = /\[(faq|errata)\]([\s\S]*?)\[\/\1\]/gi;

/** Remplace [faq] et [errata] par un passage surligné suivi de sa mention. */
export function expandFaqMarks(text: string): string {
  return text.replace(FAQ_TAG, (_match, kind: string, inner: string) =>
    kind.toLowerCase() === "faq" ? `[mark]${inner}[/mark][sup]FAQ[/sup]` : `[mark][i]${inner}[/i][/mark][sup]Errata[/sup]`
  );
}

/** Le texte contient-il des ajouts de la FAQ ? */
export function hasFaqMarks(text: string): boolean {
  return /\[(faq|errata)\]/i.test(text);
}

/** Toutes les conversions propres au wiki, avant le rendu BBCode. */
export function expandWikiMarkup(text: string): string {
  return expandFaqMarks(text);
}

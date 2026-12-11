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

const FAQ_TAG = /\[(faq|errata)(?:=([^\]]{1,40}))?\]([\s\S]*?)\[\/\1\]/gi;

/**
 * Remplace [faq] et [errata] par un passage surligné suivi de sa mention. Avec une date (`[errata=novembre 2026]…`),
 * le passage vient d'une FAQ plus récente que le livre, publiée en anglais seulement : c'est une traduction non
 * officielle, et la mention le dit.
 */
export function expandFaqMarks(text: string): string {
  return text.replace(FAQ_TAG, (_match, kind: string, date: string | undefined, inner: string) => {
    const isFaq = kind.toLowerCase() === "faq";
    // Une mention datée renvoie à l'historique de la page, qui montre l'avant et l'après
    const label = date ? `[goto=historique-regles]${isFaq ? "FAQ" : "Errata"} ${date.trim()}, traduction non officielle[/goto]` : isFaq ? "FAQ" : "Errata";
    return isFaq ? `[mark]${inner}[/mark][sup]${label}[/sup]` : `[mark][i]${inner}[/i][/mark][sup]${label}[/sup]`;
  });
}

/** Le texte contient-il des ajouts de la FAQ ? */
export function hasFaqMarks(text: string): boolean {
  return /\[(faq|errata)(=[^\]]*)?\]/i.test(text);
}

/** Toutes les conversions propres au wiki, avant le rendu BBCode. */
export function expandWikiMarkup(text: string): string {
  return expandFaqMarks(text);
}

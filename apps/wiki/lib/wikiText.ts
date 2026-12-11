/**
 * Liens entre pages du wiki (carte 229). Dans un texte, `[wiki=esquive]Esquive[/wiki]` (ou `[wiki]esquive[/wiki]`)
 * renvoie vers la page « esquive ». Avant l'affichage, la balise devient un lien BBCode ordinaire vers /fiche/<slug>,
 * qui redirige vers la bonne rubrique : le moteur BBCode partagé (@bbfrance/bbcode) n'a pas à connaître le wiki.
 * Ce fichier n'importe que entryTypes.ts, pour être testé seul (tests/unit/wikiText.test.mjs).
 */
import { SLUG_PATTERN } from "./entryTypes";

const WIKI_TAG = /\[wiki(?:=([a-z0-9-]{1,80}))?\]([\s\S]*?)\[\/wiki\]/gi;

/** Remplace les balises [wiki] par des liens BBCode ; une adresse invalide laisse le texte seul. */
export function expandWikiLinks(text: string): string {
  return text.replace(WIKI_TAG, (_match, slug: string | undefined, label: string) => {
    const target = (slug ?? label).trim().toLowerCase();
    if (!SLUG_PATTERN.test(target)) return label;
    return `[url=/fiche/${target}]${label}[/url]`;
  });
}

/** Adresses des pages citées par un texte, sans doublon. */
export function extractWikiSlugs(text: string): string[] {
  const slugs = new Set<string>();
  for (const match of text.matchAll(WIKI_TAG)) {
    const target = (match[1] ?? match[2]).trim().toLowerCase();
    if (SLUG_PATTERN.test(target)) slugs.add(target);
  }
  return [...slugs];
}

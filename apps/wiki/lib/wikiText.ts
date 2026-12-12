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

/**
 * Passages montrés tels quels ([code]…[/code], [noparse]…[/noparse], carte 232) : les conversions du wiki
 * (intertitres, marques de la FAQ, liens relevés) ne les touchent pas. Ils sont mis de côté le temps de la conversion.
 */
const VERBATIM = /\[(code|noparse)\][\s\S]*?\[\/\1\]/gi;

let verbatimCall = 0;

function outsideVerbatim(text: string, convert: (text: string) => string): string {
  const kept: string[] = [];
  // Une marque propre à cet appel : deux appels imbriqués ne remettent pas les passages l'un de l'autre
  const call = ++verbatimCall;
  const masked = text.replace(VERBATIM, (block) => {
    kept.push(block);
    return `\u0003${call}:${kept.length - 1}\u0003`;
  });
  if (kept.length === 0) return convert(text);
  return convert(masked).replace(new RegExp(`\u0003${call}:(\\d+)\u0003`, "g"), (_match, index: string) => kept[Number(index)] ?? "");
}

const WIKI_TAG = /\[wiki(?:=([a-z0-9-]{1,80})(?:#[a-z0-9-]{1,60})?)?\]([\s\S]*?)\[\/wiki\]/gi;

/** Adresses des pages citées par un texte, sans doublon. */
export function extractWikiSlugs(text: string): string[] {
  const slugs = new Set<string>();
  for (const match of text.replace(VERBATIM, "").matchAll(WIKI_TAG)) {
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

/**
 * Intertitres du livre : une ligne qui ne contient qu'un passage en gras tout en capitales (« [b]POUSSÉES À LA
 * CHAÎNE[/b] ») devient un intertitre avec repère (`[title=poussees-a-la-chaine]…[/title]` du BBCode partagé), que le
 * sommaire de la page vise. Le texte lui-même ne change pas.
 */
const HEADING_LINE = /^\[b\]([^\[\]\n]{2,80})\[\/b\][ \t\r]*$/gm;

function isHeadingText(text: string): boolean {
  return /\p{Lu}/u.test(text) && !/\p{Ll}/u.test(text);
}

function headingId(text: string): string {
  const id = text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50)
    .replace(/-+$/, "");
  return id || "section";
}

/** Libellé de sommaire d'un intertitre en capitales : « POUSSÉES À LA CHAÎNE » → « Poussées à la chaîne ». */
function headingLabel(text: string): string {
  // « ÉQUIPES CÉLÈBRES : KARA TEMPLE HARPIES… » : seul l'intitulé avant les deux-points va au sommaire (des noms
  // propres passés en minuscules seraient faux)
  // Les sigles du jeu restent en capitales (« Les marques de la FAQ », « Gagner des PSP »)
  const lower = text.split(/\s:/)[0].trim().toLocaleLowerCase("fr").replace(/\b(faq|naf|psp|bbcode)\b/g, (word) => (word === "bbcode" ? "BBCode" : word.toUpperCase()));
  return lower.charAt(0).toLocaleUpperCase("fr") + lower.slice(1);
}

export type TextHeading = { id: string; label: string };

/** Parcourt les intertitres d'un texte et leur donne un identifiant unique (suffixe -2, -3… en cas de doublon). */
function walkHeadings(text: string, onHeading: (heading: TextHeading, raw: string) => string): string {
  const seen = new Map<string, number>();
  return outsideVerbatim(text, (outside) =>
    outside.replace(HEADING_LINE, (line: string, inner: string) => {
      if (!isHeadingText(inner)) return line;
      const base = `t-${headingId(inner)}`;
      const count = (seen.get(base) ?? 0) + 1;
      seen.set(base, count);
      return onHeading({ id: count > 1 ? `${base}-${count}` : base, label: headingLabel(inner) }, inner);
    })
  );
}

/** Les intertitres d'un texte, dans l'ordre, pour le sommaire. */
export function extractHeadings(text: string): TextHeading[] {
  const headings: TextHeading[] = [];
  walkHeadings(text, (heading) => {
    headings.push(heading);
    return "";
  });
  return headings;
}

/** Remplace les intertitres par des titres avec repère. */
export function expandHeadings(text: string): string {
  return walkHeadings(text, (heading, raw) => `[title=${heading.id}]${raw}[/title]`);
}

/**
 * Chapeau d'ambiance : un premier paragraphe long entièrement en gras (le texte d'ouverture d'un chapitre) passe en
 * italique, pour ne pas peser plus lourd que la règle qui suit. Les mots ne changent pas.
 */
export function softenLede(text: string): string {
  return text.replace(/^\[b\]([^\[\]\n]{160,})\[\/b\][ \t]*$/m, (line: string, inner: string, offset: number) => (text.slice(0, offset).trim() === "" ? `[i]${inner}[/i]` : line));
}

/**
 * Sépare le chapeau d'ambiance (premier paragraphe long entièrement en gras) du reste du texte, pour que la page le
 * replie sur téléphone. Sans chapeau, `lede` est null et `rest` est le texte entier.
 */
export function splitLede(text: string): { lede: string | null; rest: string } {
  const match = /^\s*\[b\]([^\[\]\n]{160,})\[\/b\][ \t\r]*(?:\n|$)/.exec(text);
  if (!match) return { lede: null, rest: text };
  return { lede: match[1], rest: text.slice(match[0].length).replace(/^\s*\n/, "") };
}

/** Le texte renvoie-t-il à un schéma ou à des icônes du livre (que le wiki ne reprend pas) ? */
export function mentionsBookFigure(text: string): boolean {
  return /sch[ée]mas?\s+ci-dessous|ic[ôo]nes?\b[^.]{0,80}ci-dessous|comme (?:indiqué|illustré) (?:par|sur) (?:le|les) sch[ée]ma/i.test(text);
}

/** Toutes les conversions propres au wiki, avant le rendu BBCode. */
export function expandWikiMarkup(text: string): string {
  return outsideVerbatim(text, (outside) => expandHeadings(softenLede(expandFaqMarks(outside))));
}

/**
 * Texte d'un paragraphe d'une page, du repère d'un intertitre (`t-mort`) jusqu'à l'intertitre suivant, sans
 * l'intertitre : ce qu'un renvoi vers ce repère montre dans l'aperçu au survol (carte 232). Vide si le repère n'existe pas.
 */
export function sectionText(text: string, anchor: string): string {
  const marked = walkHeadings(text, (heading, raw) => `\u0000${heading.id}\u0001${raw}\u0002`);
  const start = marked.indexOf(`\u0000${anchor}\u0001`);
  if (start < 0) return "";
  const end = marked.indexOf("\u0000", start + 1);
  // Le texte sous l'intertitre, sans l'intertitre lui-même (l'aperçu a déjà son titre)
  return marked.slice(marked.indexOf("\u0002", start) + 1, end < 0 ? undefined : end).trim();
}

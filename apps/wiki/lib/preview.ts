/**
 * Petite carte d'une page (carte 229), servie par /api/apercu/<adresse> pour l'aperçu au survol d'un lien, sur le
 * wiki comme sur le site : titre, sorte de page, image, caractéristiques d'un joueur et quelques champs.
 * Ce fichier n'importe que d'autres fichiers testables (tests/unit/preview.test.mjs).
 */
import type { WikiPreview, WikiPreviewFact } from "@bbfrance/wiki-preview";
import { isGwImageUrl, isWikiImageUrl } from "@bbfrance/wiki-preview/images";
import { ENTRY_FIELDS, META_KEYS, PICTURE_KEYS, formatFieldValue, type EntryFieldValues } from "./entryFields";
import { entryPath, typeInfo, type EntryTypeName } from "./entryTypes";
import { splitLede } from "./wikiText";

const STAT_KEYS = ["ma", "st", "ag", "pa", "av"];
const MAX_FACTS = 6;
const MAX_ITEMS = 8;
const EXCERPT_LENGTH = 280;

/**
 * Début du texte d'une page en texte simple, pour l'aperçu au survol : sans le paragraphe d'ambiance d'ouverture,
 * sans balises BBCode (le texte des liens et des passages surlignés est gardé), coupé sur un mot entier.
 */
export function plainExcerpt(bbcode: string, length = EXCERPT_LENGTH): string | undefined {
  const { rest } = splitLede(bbcode);
  const plain = rest
    .replace(/\[(faq|errata)(?:=[^\]]*)?\]|\[\/(faq|errata)\]/gi, "")
    // Balises de bloc (liste, tableau, encadré, titre) : un blanc ; balises dans la ligne (lien, gras…) : rien
    .replace(/\[\/?(?:list|\*|table|tr|td|th|box|title|quote|hr|center|right|accordion|spoiler)(?:=[^\]]*)?\]/gi, " ")
    .replace(/\[\/?[a-z]+(?:=[^\]]*)?\]/gi, "")
    .replace(/\s+/g, " ")
    .replace(/\s+([,.;:!?)])/g, "$1")
    .trim();
  if (!plain) return undefined;
  if (plain.length <= length) return plain;
  const cut = plain.slice(0, length);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), length - 40)).trim()}…`;
}

/** `gwHidden` : réglage qui masque le contenu de Games Workshop ; ses images sont alors retirées de la carte. */
export function buildPreview(entry: { slug: string; title: string; type: EntryTypeName; fields: EntryFieldValues; text?: string; gwText?: boolean; path?: string; within?: string }, gwHidden = false): WikiPreview {
  const specs = ENTRY_FIELDS[entry.type];
  const values = entry.fields;
  const stats: WikiPreviewFact[] = specs
    .filter((spec) => STAT_KEYS.includes(spec.key) && values[spec.key] !== undefined)
    .map((spec) => ({ label: spec.label, value: formatFieldValue(spec, values[spec.key]) }));
  const facts: WikiPreviewFact[] = [];
  for (const spec of specs) {
    if (facts.length >= MAX_FACTS) break;
    if (STAT_KEYS.includes(spec.key) || PICTURE_KEYS.has(spec.key) || META_KEYS.has(spec.key) || spec.key === "clarifies") continue;
    const value = values[spec.key];
    if (value === undefined || (spec.kind === "flag" && value !== true)) continue;
    const text = Array.isArray(value)
      ? value.slice(0, MAX_ITEMS).join(", ") + (value.length > MAX_ITEMS ? ` et ${value.length - MAX_ITEMS} autre${value.length - MAX_ITEMS > 1 ? "s" : ""}` : "")
      : formatFieldValue(spec, value);
    if (text) facts.push({ label: spec.label, value: text });
  }
  const gwImage = isGwImageUrl(values.image);
  const image = isWikiImageUrl(values.image) && !(gwImage && gwHidden) ? values.image : undefined;
  return {
    slug: entry.slug,
    title: entry.title,
    // Une page-renvoi (carte 232) dit où elle mène : « blessure · Tableau des Blessures & Éliminations »
    kind: entry.within ? `${typeInfo(entry.type).singular} · ${entry.within}` : typeInfo(entry.type).singular,
    path: entry.path ?? entryPath(entry.type, entry.slug),
    image,
    imageCaption: image && typeof values.imageCaption === "string" ? values.imageCaption : undefined,
    imageCredit: image && gwImage ? "© Games Workshop" : undefined,
    stats,
    facts,
    // Le texte de Games Workshop disparaît aussi de l'aperçu quand le réglage gwContentHidden est posé
    excerpt: entry.text && !(gwHidden && entry.gwText) ? plainExcerpt(entry.text) : undefined,
  };
}

/** Origines autorisées à lire les aperçus depuis un navigateur (variable WIKI_PREVIEW_ORIGINS, séparées par des virgules). */
export function allowedPreviewOrigin(origin: string | null, setting: string | undefined): string | null {
  if (!origin || !setting) return null;
  const allowed = setting.split(",").map((value) => value.trim().replace(/\/+$/, "")).filter(Boolean);
  return allowed.includes(origin) ? origin : null;
}

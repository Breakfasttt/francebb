/**
 * Aperçu d'une page du wiki des règles (carte 229) : la « petite carte » renvoyée par l'adresse publique du wiki
 * `/api/apercu/<adresse>`, et sa lecture sûre côté navigateur. Ce fichier n'importe que images.ts, pour être testé seul.
 */
import { isWikiImageUrl } from "./images";

/** Une ligne de la carte : « Coût : 90 000 po ». */
export interface WikiPreviewFact {
  label: string;
  value: string;
}

export interface WikiPreview {
  slug: string;
  title: string;
  /** Sorte de page au singulier : « compétence », « Star Player »… */
  kind: string;
  /** Adresse de la page sur le wiki, sans le domaine : /competences/esquive */
  path: string;
  /** Image de la fiche (ImgBB ou site de Games Workshop), si elle en a une */
  image?: string;
  /** Crédit à afficher sous l'image (« © Games Workshop »), si elle vient de Games Workshop */
  imageCredit?: string;
  imageCaption?: string;
  /** Caractéristiques d'un joueur (M, F, AG, CP, AR), dans l'ordre */
  stats: WikiPreviewFact[];
  facts: WikiPreviewFact[];
  /** Début du texte de la page (la règle elle-même), en texte simple, pour lire la règle sans ouvrir la page */
  excerpt?: string;
}

/** Adresse d'une page du wiki valide : minuscules, chiffres et tirets. */
export const WIKI_SLUG_PATTERN = /^[a-z0-9](?:[a-z0-9-]{0,78}[a-z0-9])?$/;

/** Vrai si la page a une petite carte ; sinon l'aperçu montre seulement son titre et sa rubrique. */
export function hasCard(preview: WikiPreview): boolean {
  return Boolean(preview.image) || preview.stats.length > 0 || preview.facts.length > 0 || Boolean(preview.excerpt);
}

const MAX_TEXT = 300;

function text(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim().slice(0, MAX_TEXT) : null;
}

function facts(value: unknown, max: number): WikiPreviewFact[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => (item && typeof item === "object" ? { label: text((item as Record<string, unknown>).label), value: text((item as Record<string, unknown>).value) } : null))
    .filter((item): item is WikiPreviewFact => Boolean(item?.label && item.value))
    .slice(0, max);
}

/**
 * Lit la réponse JSON du wiki sans lui faire confiance : un champ manquant ou d'un mauvais genre est ignoré, une image
 * qui n'est pas hébergée par ImgBB est retirée. Renvoie null si la réponse n'est pas un aperçu.
 */
export function readWikiPreview(data: unknown): WikiPreview | null {
  if (!data || typeof data !== "object") return null;
  const raw = data as Record<string, unknown>;
  const slug = text(raw.slug);
  const title = text(raw.title);
  const path = text(raw.path);
  if (!slug || !WIKI_SLUG_PATTERN.test(slug) || !title || !path || !/^\/[a-z0-9/-]+$/.test(path)) return null;
  const image = text(raw.image);
  return {
    slug,
    title,
    kind: text(raw.kind) ?? "",
    path,
    image: image && isWikiImageUrl(image) ? image : undefined,
    imageCredit: text(raw.imageCredit) ?? undefined,
    imageCaption: text(raw.imageCaption) ?? undefined,
    stats: facts(raw.stats, 5),
    facts: facts(raw.facts, 8),
    excerpt: text(raw.excerpt) ?? undefined,
  };
}

/**
 * Adresse de la page visée par un lien, si c'est une page du wiki : attribut `data-wiki-slug`, ou lien
 * `<wiki>/fiche/<adresse>` (adresse collée dans un message). `wikiOrigin` vide = le wiki lui-même.
 */
export function wikiSlugFromLink(link: { dataset: { wikiSlug?: string }; href: string }, wikiOrigin: string, pageOrigin: string): string | null {
  const fromData = link.dataset.wikiSlug;
  if (fromData && WIKI_SLUG_PATTERN.test(fromData)) return fromData;
  let url: URL;
  try {
    url = new URL(link.href, pageOrigin);
  } catch {
    return null;
  }
  const expectedOrigin = wikiOrigin ? new URL(wikiOrigin).origin : pageOrigin;
  if (url.origin !== expectedOrigin) return null;
  const match = /^\/fiche\/([a-z0-9-]+)\/?$/.exec(url.pathname);
  return match && WIKI_SLUG_PATTERN.test(match[1]) ? match[1] : null;
}

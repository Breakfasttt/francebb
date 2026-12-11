/**
 * Images du wiki des règles (carte 229) : le wiki n'héberge aucune image. Il accepte deux sortes d'adresses :
 * - ImgBB : les images envoyées par les membres ;
 * - Games Workshop : des images que Games Workshop a lui-même mises en libre accès sur ses sites (boutique,
 *   Warhammer Community). Le wiki les affiche par un lien direct, sans les copier, avec le crédit « © Games Workshop »
 *   et un lien vers la page d'origine ; le réglage qui masque le contenu de Games Workshop les masque aussi.
 * Ce fichier n'importe rien, pour être testé seul et partagé par le wiki et l'aperçu des liens.
 */

/** Domaines des images de Games Workshop (sites officiels en libre accès). */
export const GW_IMAGE_HOSTS = ["assets.warhammer-community.com", "www.warhammer-community.com", "www.warhammer.com", "warhammer.com"];
const ALL_HOSTS = ["i.ibb.co", ...GW_IMAGE_HOSTS];

function parse(value: unknown): URL | null {
  if (typeof value !== "string" || value.length > 500 || /["'<>\s\\]/.test(value)) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password ? url : null;
  } catch {
    return null;
  }
}

/** Adresse d'image acceptée par le wiki : https, sur ImgBB ou un site de Games Workshop. */
export function isWikiImageUrl(value: unknown): value is string {
  const url = parse(value);
  return url !== null && ALL_HOSTS.includes(url.hostname);
}

/** Image hébergée par Games Workshop (crédit obligatoire, masquée avec le contenu de Games Workshop). */
export function isGwImageUrl(value: unknown): value is string {
  const url = parse(value);
  return url !== null && GW_IMAGE_HOSTS.includes(url.hostname);
}

/** Page source d'une image : une adresse https d'un site de Games Workshop, sinon rien. */
export function isGwSourcePage(value: unknown): value is string {
  const url = parse(value);
  return url !== null && GW_IMAGE_HOSTS.includes(url.hostname);
}

/**
 * Pour qui joue un Star Player : son champ « Joue pour » liste des ligues ou des règles spéciales d'équipe
 * (« Favoris de Nurgle »), ou bien « Toute équipe », ou « Toute équipe sauf … ». Une équipe peut recruter le Star
 * Player si l'une de ses ligues ou règles spéciales est listée, ou s'il joue pour toute équipe (sauf exception qui la
 * nomme). Ce fichier n'importe rien, pour être testé seul (tests/unit/playsFor.test.mjs).
 */

const ANY = /^toute équipe$/i;
const ANY_EXCEPT = /^toute équipe sauf\s+(.+)$/i;

/** Les valeurs de « Joue pour » qui ne sont pas des ligues ni des règles (« Toute équipe… »). */
export function isAnyTeamValue(value: string): boolean {
  return ANY.test(value.trim()) || ANY_EXCEPT.test(value.trim());
}

/** Le Star Player joue-t-il pour une équipe qui a cette ligue ou cette règle spéciale ? */
export function playsForMatches(playsFor: string[], affiliation: string): boolean {
  const target = affiliation.trim().toLowerCase();
  return playsFor.some((raw) => {
    const value = raw.trim();
    if (value.toLowerCase() === target || ANY.test(value)) return true;
    const except = ANY_EXCEPT.exec(value);
    return Boolean(except && !except[1].toLowerCase().includes(target));
  });
}

/** Le Star Player peut-il jouer pour une équipe qui a l'une de ces ligues ou règles spéciales ? */
export function playsForTeam(playsFor: string[], affiliations: string[]): boolean {
  return affiliations.some((affiliation) => playsForMatches(playsFor, affiliation));
}

/**
 * Coups de Pouce qu'une équipe peut acheter (carte 231), d'après le champ « Accessible à » de chaque Coup de Pouce :
 * « Toute équipe », « Toute équipe avec la règle spéciale X », « Toute équipe qui peut embaucher un Apothicaire »,
 * « Prix variable » ou « Diverses équipes » (ouverts à tous) ; ceux d'une ligue à thème (Spike!) sont à part.
 * Une règle spéciale au choix (« Favoris de (au choix : Khorne, Nurgle…) ») ouvre le Coup de Pouce sous condition.
 * Ce fichier n'importe rien, pour être testé seul (tests/unit/inducements.test.mjs).
 */

export type TeamForInducements = { specialRules: string[]; apothecary: boolean };
export type InducementAccess = { available: boolean; note?: string };

const RULE_PREFIX = /^toute équipe avec la règle spéciale\s+(.+)$/i;

export function inducementAccess(access: string | undefined, team: TeamForInducements): InducementAccess {
  const text = (access ?? "").trim();
  if (!text || /ligue à thème/i.test(text)) return { available: false };
  const rule = RULE_PREFIX.exec(text);
  if (rule) {
    const wanted = rule[1].trim().toLowerCase();
    if (team.specialRules.some((own) => own.toLowerCase().startsWith(wanted))) return { available: true };
    // « Favoris de (au choix : …) » : possible si l'équipe choisit ce dieu
    const god = /^favoris de\s+(.+)$/i.exec(rule[1].trim())?.[1];
    if (god && team.specialRules.some((own) => /^favoris de \(/i.test(own) && (own.toLowerCase().includes(god.toLowerCase()) || /au choix\)/i.test(own)))) {
      return { available: true, note: `si l'équipe choisit les ${rule[1].trim()}` };
    }
    return { available: false };
  }
  if (/^toute équipe qui peut embaucher un apothicaire/i.test(text)) return { available: team.apothecary };
  if (/^toute équipe/i.test(text)) {
    const extra = /\((.+)\)\s*$/.exec(text)?.[1];
    return { available: true, note: extra };
  }
  if (/^(prix variable|diverses équipes)/i.test(text)) return { available: true, note: text };
  return { available: false };
}

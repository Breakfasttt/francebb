/**
 * Image qui représente chaque rubrique sur l'accueil : une photo ou une illustration de Games Workshop affichée en
 * lien direct depuis Warhammer Community (jamais copiée ni réhébergée), avec l'article d'où elle vient. `top` cale le
 * recadrage en haut de l'image (sujet dont la tête serait coupée). Une rubrique absente garde une case sans image.
 */
import type { EntryTypeName } from "./entryTypes";

const A = "https://assets.warhammer-community.com/";
const W = "https://www.warhammer-community.com/en-gb/articles/";

/** `cutout` : figurine détourée sur fond blanc, que les thèmes clairs fondent dans la teinte de la case. */
export type SectionImage = { src: string; source: string; top?: boolean; cutout?: boolean };

export const SECTION_IMAGES: Partial<Record<EntryTypeName, SectionImage>> = {
  RULE: { src: `${A}articles/0-2026/december/wc-04-12/bb_update-dec09-brets-v0vbrvseq5.jpg`, source: `${W}0yv5odwz/blood-bowl-december-update-gives-deathrollers-and-dashing-knights-new-life/` },
  SKILL: { src: `${A}articles/de15feb4-fee3-4cff-bf9e-d7231f006f22/hiod0m7wxyznu5ca.jpg`, source: `${W}Xi8BPyKJ/making-an-exhibition-its-a-blood-bowl-grandstand-on-warhammer/` },
  TRAIT: { src: `${A}articles/53922484-6dfc-46ed-ae94-c719523e710a/hcjeg6t7oisdjavo.jpg`, source: `${W}qw4DbsTB/jim-bob-present-how-to-paint-and-play-blood-bowl/`, cutout: true },
  TEAM: { src: `${A}bb_bretonnia-oct22-teampic-sduftijre1.jpg`, source: `${W}axbbe1m8/gallantry-and-gleaming-armour-abound-as-the-bretonnians-hit-the-gridiron/` },
  POSITIONAL: { src: `${A}bb_norse-jul29-art2-mmuqujrjfd.jpg`, source: `${W}izw68lgb/touchline-tactics-how-to-play-norse-in-blood-bowl/`, top: true, cutout: true },
  STAR_PLAYER: { src: `${A}gallery/all/ydno0uf8sfxxobzu.jpg`, source: `${W}c96KzhAg/more-than-just-good-looks/`, top: true, cutout: true },
  PRAYER: { src: `${A}gallery/all/9wne4b9qksq6m1a2.jpg`, source: `${W}D2EfZ25Q/meet-blood-bowl-pitchside-report/` },
  INDUCEMENT: { src: `${A}articles/70a5f09a-aed4-47fc-85ed-27ceafd3df72/dqtxqxbwx4cid9qp.jpg`, source: `${W}AgvVFsLD/refs-and-cheerleaders-return-to-blood-bowl/`, cutout: true },
  SPECIAL_RULE: { src: `${A}articles/70a5f09a-aed4-47fc-85ed-27ceafd3df72/nfaob1o60mmlsqvw.jpg`, source: `${W}AgvVFsLD/refs-and-cheerleaders-return-to-blood-bowl/`, cutout: true },
  WEATHER: { src: `${A}bb_faq-may20-terrain3-gnshkvkqgm.jpg`, source: `${W}wqewdcvv/blood-bowl-faqs-games-designers-notes/` },
  KICKOFF: { src: `${A}articles/0-2026/november/wc-16-11/bb_nightgobnotes-nov19-terrainwide2-vacssxfr1z.jpg`, source: `${W}cldbqvox/designers-notes-night-goblin-blood-bowl-team/` },
  CASUALTY: { src: `${A}articles/de15feb4-fee3-4cff-bf9e-d7231f006f22/6rczxbmsykdcto5g.jpg`, source: `${W}Xi8BPyKJ/making-an-exhibition-its-a-blood-bowl-grandstand-on-warhammer/`, cutout: true },
  FAQ: { src: `${A}sundaypreview-oct26-bb_02-rulebook-p4czygtdyb.jpg`, source: `${W}prxigetv/sunday-preview-the-third-season-of-blood-bowl-is-underway/`, cutout: true },
  NAF: { src: `${A}bb_event-apr24-teamwide-poqsppyhzt.jpg`, source: `${W}meqa1maz/blood-bowl-quick-snap-tournament-review/` },
  LORE: { src: `${A}articles/de15feb4-fee3-4cff-bf9e-d7231f006f22/ctfyan1chtnaj2p7.jpg`, source: `${W}Xi8BPyKJ/making-an-exhibition-its-a-blood-bowl-grandstand-on-warhammer/` },
  KEYWORD: { src: `${A}bb_starplayers-oct30-cards-tjnscbpzfy.jpg`, source: `${W}toadzzpx/download-star-player-rules-in-preparation-for-the-new-edition-of-blood-bowl/` },
};

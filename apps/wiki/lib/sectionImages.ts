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
  TRAIT: { src: `${A}gallery/all/u6wcs6chrbq2ugtn.jpg`, source: `${W}xETlPus8/jim-and-bobs-guide-to-blood-bowl-leagues/` },
  TEAM: { src: `${A}bb_bretonnia-oct22-teampic-sduftijre1.jpg`, source: `${W}axbbe1m8/gallantry-and-gleaming-armour-abound-as-the-bretonnians-hit-the-gridiron/` },
  POSITIONAL: { src: `${A}articles/155e2439-18ca-445d-92eb-8826b821306b/m1fiwshipx3a8ven.jpg`, source: `${W}QDKaW64U/blood-bowl-team-showcase-the-warhammer-design-studio-league/` },
  STAR_PLAYER: { src: `${A}bb_starplayers-oct30-cards-tjnscbpzfy.jpg`, source: `${W}toadzzpx/download-star-player-rules-in-preparation-for-the-new-edition-of-blood-bowl/` },
  PRAYER: { src: `${A}articles/18476a0d-9c7c-4258-9ad4-c116599b33f8/9embsgd2qozc8s7x.jpg`, source: `${W}IxL2kGBV/download-free-rules-for-some-of-blood-bowls-most-dangerous-star-players/` },
  INDUCEMENT: { src: `${A}bb_starplayers-oct30-terrain-3rvwk1bv1s.jpg`, source: `${W}toadzzpx/download-star-player-rules-in-preparation-for-the-new-edition-of-blood-bowl/` },
  SPECIAL_RULE: { src: `${A}gallery/all/i5qgkb7dbrh4inpe.jpg`, source: `${W}xETlPus8/jim-and-bobs-guide-to-blood-bowl-leagues/` },
  WEATHER: { src: `${A}bb_faq-may20-terrain3-gnshkvkqgm.jpg`, source: `${W}wqewdcvv/blood-bowl-faqs-games-designers-notes/` },
  KICKOFF: { src: `${A}articles/0-2026/august/wc03-08/bb_sevens-aug04-terrain2-dvbgvjzxkp.jpg`, source: `${W}f0owm2ar/designers-notes-on-blood-bowl-sevens/` },
  CASUALTY: { src: `${A}articles/0797a4d6-4742-4191-b517-22b9b916cb7b/aeopedyfovxzkgtp.jpg`, source: `${W}gLa38mIl/the-only-thing-arriving-with-a-bigger-bang-than-barik-farblasts-bazooka-is-todays-blood-bowl-faq/` },
  FAQ: { src: `${A}bb_teamupdates-oct28-norse-w1otxibqy8.jpg`, source: `${W}64evk1wu/find-out-what-team-changes-the-warhammer-studio-are-looking-forward-to-in-blood-bowl/` },
  NAF: { src: `${A}gallery/all/bloodbowl-feb19-trophy3nc.jpg`, source: `${W}xETlPus8/jim-and-bobs-guide-to-blood-bowl-leagues/` },
  LORE: { src: `${A}articles/de15feb4-fee3-4cff-bf9e-d7231f006f22/ctfyan1chtnaj2p7.jpg`, source: `${W}Xi8BPyKJ/making-an-exhibition-its-a-blood-bowl-grandstand-on-warhammer/` },
};

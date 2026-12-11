/** Tests unitaires des listes construites toutes seules (lib/reverseLinks.ts, carte 229). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { reverseGroups } from "../../lib/reverseLinks.ts";

const index = [
  { slug: "humains", title: "Humains", type: "TEAM", parentSlug: null, fields: { leagues: ["Classique du Vieux Monde"], specialRules: ["Capitaine"] } },
  { slug: "khorne", title: "Khorne", type: "TEAM", parentSlug: null, fields: { leagues: ["Clash du Chaos"], specialRules: ["Bagarreurs Brutaux", "Favoris de Khorne"] } },
  { slug: "humains-blitzeur", title: "Blitzeur Humain", type: "POSITIONAL", parentSlug: "humains", fields: { skills: ["Blocage", "Tacle"] } },
  { slug: "ogre", title: "Ogre", type: "POSITIONAL", parentSlug: "humains", fields: { skills: ["Solitaire (4+)"] } },
  { slug: "griff", title: "Griff Oberwald", type: "STAR_PLAYER", parentSlug: null, fields: { skills: ["Blocage"], playsFor: ["Classique du Vieux Monde"] } },
];

test("une compétence liste les joueurs et Star Players qui l'ont", () => {
  const groups = reverseGroups("blocage", index);
  assert.deepEqual(groups.map((g) => g.title), ["Joueurs qui l'ont au départ (1)", "Star Players qui l'ont (1)"]);
  assert.equal(groups[0].items[0].detail, "Humains");
});

test("un trait à paramètre et une règle « Favori de… » sont retrouvés", () => {
  assert.equal(reverseGroups("solitaire-x", index)[0].items[0].slug, "ogre");
  assert.equal(reverseGroups("favori-de", index)[0].items[0].slug, "khorne");
});

test("une ligue liste ses équipes et ses Star Players", () => {
  const groups = reverseGroups("classique-du-vieux-monde", index);
  assert.deepEqual(groups.map((g) => g.items.map((i) => i.slug)), [["humains"], ["griff"]]);
});

test("une catégorie de compétences liste les joueurs qui y ont accès", () => {
  const withAccess = [...index, { slug: "nain-blitzeur", title: "Blitzeur Nain", type: "POSITIONAL", parentSlug: null, fields: { primary: "F, G", secondary: "P" } }];
  assert.deepEqual(reverseGroups("competences-de-force", withAccess).map((g) => g.title), ["Joueurs qui y ont accès en Principal (1)"]);
  assert.deepEqual(reverseGroups("competences-de-passe", withAccess).map((g) => g.title), ["Joueurs qui y ont accès en Secondaire (1)"]);
});

test("un mot-clé liste les joueurs et Star Players qui le portent", () => {
  const withKeywords = [
    { slug: "humains-blitzeur", title: "Blitzeur Humain", type: "POSITIONAL", parentSlug: null, fields: { keywords: ["Humain", "Blitzeur"] } },
    { slug: "griff", title: "Griff Oberwald", type: "STAR_PLAYER", parentSlug: null, fields: { keywords: ["Humain", "Blitzeur"] } },
    { slug: "orque-blitzeur", title: "Blitzeur Orque", type: "POSITIONAL", parentSlug: null, fields: { keywords: ["Orque", "Blitzeur"] } },
  ];
  assert.deepEqual(reverseGroups("humain", withKeywords).map((g) => g.items.map((i) => i.slug)), [["humains-blitzeur"], ["griff"]]);
  assert.equal(reverseGroups("blitzeur", withKeywords)[0].items.length, 2);
});

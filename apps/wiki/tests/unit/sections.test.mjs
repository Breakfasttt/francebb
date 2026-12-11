// Réglages des rubriques (carte 230) : sous-groupes d'une liste, groupes de l'accueil.
import { test } from "node:test";
import assert from "node:assert/strict";
import { groupBySubgroups, homeGroups } from "../../lib/sections.ts";

const pages = [
  { slug: "touchdown", title: "Touchdown" },
  { slug: "actions-de-blocage", title: "Actions de Blocage" },
  { slug: "jeu-en-ligue", title: "Jeu en Ligue" },
];

test("sans sous-groupe : une seule liste", () => {
  assert.deepEqual(groupBySubgroups([], pages), [{ title: "", items: pages }]);
});

test("pages désignées par titre ou adresse, accents et majuscules ignorés, le reste à la fin", () => {
  const groups = groupBySubgroups(["Le tour : actions de blocage, TOUCHDOWN", "Vide : inconnue"], pages);
  assert.deepEqual(groups.map((group) => [group.title, group.items.map((item) => item.slug)]), [
    ["Le tour", ["actions-de-blocage", "touchdown"]],
    ["Autres pages", ["jeu-en-ligue"]],
  ]);
});

test("groupes de l'accueil dans l'ordre des places", () => {
  const base = { homeHidden: false, image: null, imageSource: null, intro: "", subgroups: [] };
  const groups = homeGroups([
    { ...base, type: "TEAM", name: "Équipes", group: "Équipes et joueurs", homeOrder: 20 },
    { ...base, type: "RULE", name: "Règles du jeu", group: "Le jeu", homeOrder: 10 },
    { ...base, type: "SKILL", name: "Compétences", group: "Le jeu", homeOrder: 30 },
  ]);
  assert.deepEqual(groups.map((group) => [group.label, group.sections.map((section) => section.type)]), [
    ["Le jeu", ["RULE", "SKILL"]],
    ["Équipes et joueurs", ["TEAM"]],
  ]);
});

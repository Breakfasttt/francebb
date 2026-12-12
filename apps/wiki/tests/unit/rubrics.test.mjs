// Pages-renvois et rubriques qui sont des pages (carte 232).
import { test } from "node:test";
import assert from "node:assert/strict";
import { cleanFields, parseRedirect } from "../../lib/entryFields.ts";
import { builtinSectionOf, viewPath } from "../../lib/entryTypes.ts";
import { isInRubric, rubricContents, rubricsOf } from "../../lib/sections.ts";
import { sectionText } from "../../lib/wikiText.ts";

test("renvoi : une page, avec ou sans repère", () => {
  assert.deepEqual(parseRedirect("rubrique-blessures#t-mort"), { slug: "rubrique-blessures", anchor: "t-mort" });
  assert.deepEqual(parseRedirect("esquive"), { slug: "esquive", anchor: null });
  assert.equal(parseRedirect("Esquive"), null);
  assert.equal(parseRedirect("a#"), null);
  assert.equal(parseRedirect(undefined), null);
});

test("renvoi : une adresse collée depuis le navigateur est ramenée à la page et au repère", () => {
  const pasted = cleanFields("CASUALTY", { redirect: "https://wiki.example/blessures/mort#t-mort" });
  assert.deepEqual(pasted, { ok: true, fields: { redirect: "mort#t-mort" } });
  assert.equal(cleanFields("CASUALTY", { redirect: "pas une adresse !" }).ok, false);
  assert.deepEqual(cleanFields("SKILL", { rubriques: "Tableau des Blessures\n\nMa rubrique" }), { ok: true, fields: { rubriques: ["Tableau des Blessures", "Ma rubrique"] } });
});

test("texte d'un paragraphe visé par un repère, jusqu'à l'intertitre suivant", () => {
  const text = "Intro.\n\n[b]RATE LE PROCHAIN MATCH[/b]\nLe joueur rate.\n\n[b]MORT[/b]\nLe joueur est mort.";
  assert.equal(sectionText(text, "t-rate-le-prochain-match"), "Le joueur rate.");
  assert.equal(sectionText(text, "t-mort"), "Le joueur est mort.");
  assert.equal(sectionText(text, "t-absent"), "");
});

test("adresse d'une rubrique : celle d'origine à sa place, celle d'un membre sous /rubriques", () => {
  assert.equal(builtinSectionOf("rubrique-blessures")?.type, "CASUALTY");
  assert.equal(builtinSectionOf("rubrique-rubriques"), null);
  assert.equal(builtinSectionOf("ma-rubrique"), null);
  assert.equal(viewPath("SECTION", "rubrique-blessures"), "/blessures");
  assert.equal(viewPath("SECTION", "ma-rubrique"), "/rubriques/ma-rubrique");
  assert.equal(viewPath("SKILL", "esquive"), "/competences/esquive");
});

const blessures = { slug: "rubrique-blessures", title: "Tableau des Blessures & Éliminations", type: "CASUALTY", names: ["rubrique-blessures", "Tableau des Blessures & Éliminations", "blessures", "Blessures"] };
const perso = { slug: "ma-rubrique", title: "Ma rubrique", type: null, names: ["ma-rubrique", "Ma rubrique"] };
const page = (slug, type, fields = {}) => ({ slug, title: slug, type, fields });

test("une page est dans la rubrique de sa sorte et dans celles de son champ « Rubriques »", () => {
  const esquive = page("esquive", "SKILL", { rubriques: ["ma rubrique", "Blessures"] });
  assert.equal(isInRubric(page("mort", "CASUALTY"), blessures), true);
  assert.equal(isInRubric(esquive, blessures), true);
  assert.equal(isInRubric(esquive, perso), true);
  assert.equal(isInRubric(page("blocage", "SKILL"), perso), false);
  assert.deepEqual(rubricsOf(esquive, [blessures, perso]).map((rubric) => rubric.slug), ["rubrique-blessures", "ma-rubrique"]);
});

test("une rubrique liste ses sous-rubriques et ses pages, sans les renvois vers elle-même", () => {
  const items = [
    page("mort", "CASUALTY", { redirect: "rubrique-blessures#t-mort" }),
    page("tableau-perso", "CASUALTY"),
    page("ma-rubrique", "SECTION", { rubriques: ["blessures"] }),
    page("rubrique-blessures", "SECTION"),
  ];
  const { subRubrics, pages } = rubricContents(blessures, items);
  assert.deepEqual(subRubrics.map((item) => item.slug), ["ma-rubrique"]);
  assert.deepEqual(pages.map((item) => item.slug), ["tableau-perso"]);
});

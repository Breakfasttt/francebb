/** Tests unitaires des champs des pages et des adresses (lib/entryFields.ts, lib/entryTypes.ts, carte 229). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { cleanFields } from "../../lib/entryFields.ts";
import { slugify, SLUG_PATTERN, typeFromSection, entryPath, linkSlugCandidates, accessCategories, skillCategoryPage } from "../../lib/entryTypes.ts";

test("un positionnel garde ses champs connus, retire les autres", () => {
  const result = cleanFields("POSITIONAL", { ma: "6", st: 3, cost: "50 000", skills: "Esquive\n\nMinus", hack: "<script>" });
  assert.equal(result.ok, true);
  assert.deepEqual(result.fields, { ma: "6", st: "3", cost: 50000, skills: ["Esquive", "Minus"] });
});

test("un coût qui n'est pas un nombre est refusé", () => {
  const result = cleanFields("INDUCEMENT", { cost: "beaucoup" });
  assert.equal(result.ok, false);
});

test("des champs absents ou non objet donnent une fiche vide", () => {
  assert.deepEqual(cleanFields("RULE", "n'importe quoi"), { ok: true, fields: {} });
  assert.deepEqual(cleanFields("SKILL", null), { ok: true, fields: {} });
});

test("adresse tirée d'un titre", () => {
  assert.equal(slugify("Prière à Nuffle : Bombe !"), "priere-a-nuffle-bombe");
  assert.equal(slugify("L’Écureuil d'Akhorne"), "l-ecureuil-d-akhorne");
  assert.match(slugify("Glissade Contrôlée"), SLUG_PATTERN);
  assert.equal(typeFromSection("competences").type, "SKILL");
  assert.equal(typeFromSection("inconnue"), null);
  assert.equal(entryPath("SKILL", "esquive"), "/competences/esquive");
});

test("un nom cité dans un champ mène à la page de sa compétence, de sa règle ou de sa ligue", () => {
  assert.deepEqual(linkSlugCandidates("Esquive"), ["esquive", "esquive-x"]);
  assert.equal(linkSlugCandidates("Solitaire (4+)")[1], "solitaire-x");
  assert.equal(linkSlugCandidates("Animosité (tous)")[1], "animosite-x");
  assert.equal(linkSlugCandidates("Chaîne et Boulet")[0], "chaines-et-boulet");
  assert.ok(linkSlugCandidates("Favoris de Khorne").includes("favori-de"));
  assert.equal(linkSlugCandidates("Défi des Bas-fonds")[0], "la-ligue-defi-des-bas-fonds");
});

test("les lettres d'accès mènent aux pages des catégories de compétences", () => {
  assert.deepEqual(accessCategories("F, G").map((a) => a.page?.slug), ["competences-de-force", "competences-generales"]);
  assert.deepEqual(accessCategories("G / A").map((a) => a.text), ["G", "A"]);
  assert.equal(accessCategories("X")[0].page, null);
  assert.equal(skillCategoryPage("scélérate")?.slug, "competences-scelerates");
});

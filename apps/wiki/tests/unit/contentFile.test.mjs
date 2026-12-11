/** Tests unitaires du format des fiches préparées dans le dépôt (lib/contentFile.ts, carte 229). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { formatContentFile, parseContentFile } from "../../lib/contentFile.ts";

const SAMPLE = `---
type: SKILL
title: Esquive
sortKey: 3
sourceKind: GW_BOOK
sourceRef: page 78
fields: {"category":"Agilité"}
---
Une fois par tour, ce joueur peut relancer…
=== notes ===
Exemple de jeu.
=== conseils ===
À prendre tôt.
`;

test("lecture d'une fiche complète", () => {
  const result = parseContentFile("esquive", SAMPLE);
  assert.equal(result.ok, true);
  assert.equal(result.file.title, "Esquive");
  assert.equal(result.file.sortKey, 3);
  assert.deepEqual(result.file.fields, { category: "Agilité" });
  assert.equal(result.file.officialText, "Une fois par tour, ce joueur peut relancer…");
  assert.equal(result.file.body, "Exemple de jeu.");
  assert.equal(result.file.translation, "");
  assert.equal(result.file.tips, "À prendre tôt.");
  assert.equal(result.file.history, "");
});

test("aller-retour écriture puis lecture", () => {
  const parsed = parseContentFile("esquive", SAMPLE).file;
  const { slug, ...rest } = parsed;
  assert.deepEqual(parseContentFile(slug, formatContentFile(rest)).file, parsed);
});

test("fiches invalides refusées", () => {
  assert.equal(parseContentFile("esquive", "pas d'en-tête").ok, false);
  assert.equal(parseContentFile("Esquive!", SAMPLE).ok, false);
  assert.equal(parseContentFile("x", SAMPLE.replace("SKILL", "AUTRE")).ok, false);
  assert.equal(parseContentFile("x", SAMPLE.replace('{"category":"Agilité"}', "{oups")).ok, false);
});

/** Tests unitaires des liens entre pages et de la comparaison de versions (carte 229). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { expandWikiLinks, extractWikiSlugs } from "../../lib/wikiText.ts";
import { hasChanges, lineDiff } from "../../lib/lineDiff.ts";

test("[wiki] devient un lien vers /fiche", () => {
  assert.equal(expandWikiLinks("Voir [wiki=esquive]Esquive[/wiki]."), "Voir [url=/fiche/esquive]Esquive[/url].");
  assert.equal(expandWikiLinks("[wiki]blocage[/wiki]"), "[url=/fiche/blocage]blocage[/url]");
});

test("une adresse piégée n'est pas transformée en lien", () => {
  assert.equal(expandWikiLinks('[wiki]javascript:alert(1)[/wiki]'), "javascript:alert(1)");
  assert.equal(expandWikiLinks('[wiki=../admin]x[/wiki]'), '[wiki=../admin]x[/wiki]');
});

test("pages citées, sans doublon", () => {
  assert.deepEqual(extractWikiSlugs("[wiki=esquive]a[/wiki] [wiki]esquive[/wiki] [wiki=blocage]b[/wiki]"), ["esquive", "blocage"]);
});

test("comparaison ligne à ligne", () => {
  const lines = lineDiff("a\nb\nc", "a\nx\nc");
  assert.deepEqual(lines, [
    { kind: "same", text: "a" },
    { kind: "removed", text: "b" },
    { kind: "added", text: "x" },
    { kind: "same", text: "c" },
  ]);
  assert.equal(hasChanges(lineDiff("a", "a")), false);
  assert.deepEqual(lineDiff("", "a"), [{ kind: "added", text: "a" }]);
});

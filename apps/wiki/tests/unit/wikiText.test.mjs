/** Tests unitaires des liens entre pages et de la comparaison de versions (carte 229). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { expandFaqMarks, extractWikiSlugs, hasFaqMarks } from "../../lib/wikiText.ts";
import { hasChanges, lineDiff } from "../../lib/lineDiff.ts";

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

test("ajouts de la FAQ : passage surligné et mention", () => {
  assert.equal(expandFaqMarks("A [faq]note[/faq] B"), "A [mark]note[/mark][sup]FAQ[/sup] B");
  assert.equal(expandFaqMarks("[errata]corrigé[/errata]"), "[mark][i]corrigé[/i][/mark][sup]Errata[/sup]");
  assert.equal(expandFaqMarks("[errata=novembre 2026]nouveau[/errata]"), "[mark][i]nouveau[/i][/mark][sup][goto=historique-regles]Errata novembre 2026, traduction non officielle[/goto][/sup]");
  assert.equal(hasFaqMarks("[faq=novembre 2026]x[/faq]"), true);
  assert.equal(hasFaqMarks("rien"), false);
  assert.equal(hasFaqMarks("x [errata]y[/errata]"), true);
});

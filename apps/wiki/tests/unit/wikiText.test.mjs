/** Tests unitaires des liens entre pages et de la comparaison de versions (carte 229). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { expandFaqMarks, expandHeadings, expandWikiMarkup, extractHeadings, extractWikiSlugs, hasFaqMarks, softenLede } from "../../lib/wikiText.ts";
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

test("intertitres du livre : repère unique, libellé de sommaire, texte inchangé", () => {
  const text = "[b]REPOUSSÉ[/b]\nLe joueur recule.\n[b]Attention[/b]\n[b]REPOUSSÉ[/b]\nEncore.";
  assert.deepEqual(extractHeadings(text), [
    { id: "t-repousse", label: "Repoussé" },
    { id: "t-repousse-2", label: "Repoussé" },
  ]);
  assert.equal(expandHeadings(text), "[title=t-repousse]REPOUSSÉ[/title]\nLe joueur recule.\n[b]Attention[/b]\n[title=t-repousse-2]REPOUSSÉ[/title]\nEncore.");
  // Un gras au milieu d'une phrase n'est pas un intertitre
  assert.deepEqual(extractHeadings("Lance [b]UN DÉ[/b] de plus."), []);
});

test("chapeau d'ambiance : seul un long premier paragraphe en gras passe en italique", () => {
  const long = "x".repeat(170);
  assert.equal(softenLede(`[b]${long}[/b]\nRègle.`), `[i]${long}[/i]\nRègle.`);
  assert.equal(softenLede(`Règle.\n[b]${long}[/b]`), `Règle.\n[b]${long}[/b]`);
  assert.equal(softenLede("[b]COURT[/b]\nRègle."), "[b]COURT[/b]\nRègle.");
});

test("intertitre suivi de noms propres : seul l'intitulé va au sommaire", () => {
  assert.deepEqual(extractHeadings("[b]ÉQUIPES CÉLÈBRES : KARA TEMPLE HARPIES[/b]\ntexte"), [{ id: "t-equipes-celebres-kara-temple-harpies", label: "Équipes célèbres" }]);
});

test("chapeau séparé du texte, renvoi aux schémas du livre", async () => {
  const { splitLede, mentionsBookFigure } = await import("../../lib/wikiText.ts");
  const long = "y".repeat(170);
  assert.deepEqual(splitLede(`[b]${long}[/b]\nRègle.`), { lede: long, rest: "Règle." });
  assert.deepEqual(splitLede("Règle."), { lede: null, rest: "Règle." });
  assert.equal(mentionsBookFigure("comme indiqué par les schémas ci-dessous"), true);
  assert.equal(mentionsBookFigure("Le joueur est repoussé."), false);
});

test("[code] et [noparse] : ni intertitre, ni marque de la FAQ, ni lien relevé à l'intérieur", () => {
  const text = "[b]VRAI TITRE[/b]\n[code][b]EXEMPLE[/b]\n[faq]x[/faq] [wiki=esquive]E[/wiki][/code] [noparse][wiki=blocage]B[/wiki][/noparse]";
  assert.deepEqual(extractHeadings(text).map((heading) => heading.id), ["t-vrai-titre"]);
  assert.deepEqual(extractWikiSlugs(text), []);
  assert.match(expandWikiMarkup(text), /\[code\]\[b\]EXEMPLE\[\/b\]\n\[faq\]x\[\/faq\]/);
});

test("sommaire : les sigles restent en capitales", () => {
  assert.deepEqual(extractHeadings("[b]LES MARQUES DE LA FAQ[/b]\n[b]GAGNER DES PSP[/b]").map((heading) => heading.label), ["Les marques de la FAQ", "Gagner des PSP"]);
});

/**
 * Tests unitaires du moteur BBCode (carte 159) : aucune formule, même en imbriquant des balises, ne doit produire
 * un attribut HTML actif (onerror, onmouseover…) ni une adresse javascript:.
 * Lancement : `pnpm test:unit` dans apps/site (lanceur de tests intégré à Node, sans navigateur ni serveur).
 * Le fichier est en .mjs pour être lu directement par Node, qui sait retirer les types de packages/bbcode/src/parser.ts.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseBBCode, parseInlineBBCode } from "@bbfrance/bbcode";

/** Formules piégées relevées par l'audit du 4 novembre 2026 (section 2.1), et variantes. */
const TRAPS = [
  "[gallery][color=rgb( onerror=alert(1) x=)]a[/color][/gallery]",
  "[img][color=rgb(/onerror=alert(1)//x=)]a[/color][/img]",
  "[url][color=rgb( onmouseover=alert(1) x=)]a[/color][/url]",
  "[url=[color=rgb( onmouseover=alert(1) x=)]a[/color]]lien[/url]",
  "[quote=[color=rgb( onmouseover=alert(1) x=)]a[/color]|p1]texte[/quote]",
  "[bbscheme][color=rgb( onerror=alert(1) x=)]a[/color][/bbscheme]",
  "[gallery][size=12]a[/size][/gallery]",
  "[img][b]x[/b][/img]",
  "[gallery]x\" onerror=alert(1) x=\"[/gallery]",
  "[url=javascript:alert(1)]lien[/url]",
  "[img]javascript:alert(1)[/img]",
  "[color=red\" onmouseover=\"alert(1)]texte[/color]",
  "[size=12px;background:url(javascript:alert(1))]texte[/size]",
  "<img src=x onerror=alert(1)>",
];

/** Un attribut d'événement (on…=) placé dans une balise HTML produite ; le navigateur accepte aussi « / » comme séparateur. */
const EVENT_ATTRIBUTE = /<[^>]*[\s/"']on[a-z]+\s*=/i;

for (const trap of TRAPS) {
  test(`aucun code actif : ${trap}`, () => {
    for (const html of [parseBBCode(trap), parseInlineBBCode(trap)]) {
      assert.doesNotMatch(html, EVENT_ATTRIBUTE, html);
      assert.doesNotMatch(html, /(href|src)\s*=\s*"\s*javascript:/i, html);
    }
  });
}

test("les spoilers n'utilisent plus d'attribut onclick", () => {
  const html = parseBBCode("[spoiler=Titre]caché[/spoiler]");
  assert.match(html, /bb-spoiler-box/);
  assert.doesNotMatch(html, /onclick/i);
});

test("les balises ordinaires fonctionnent toujours", () => {
  assert.match(parseBBCode("[color=#ff0000]rouge[/color]"), /<span style="color: #ff0000">rouge<\/span>/);
  assert.match(parseBBCode("[color=rgb(10, 20, 30)]x[/color]"), /color: rgb\(10, 20, 30\)/);
  assert.match(parseBBCode("[img]https://exemple.fr/a.png[/img]"), /<img src="https:\/\/exemple\.fr\/a\.png"/);
  assert.match(parseBBCode("[url=https://exemple.fr]lien[/url]"), /<a href="https:\/\/exemple\.fr"/);
  assert.match(parseBBCode("[gallery]https://exemple.fr/a.png,https://exemple.fr/b.png[/gallery]"), /<img src="https:\/\/exemple\.fr\/b\.png"/);
  assert.match(parseBBCode("[quote=user_1|post_1|Jean]bonjour[/quote]"), /@Jean/);
  assert.match(parseBBCode("[bbscheme]abc123[/bbscheme]"), /data-board-id="abc123"/);
});

test("citations (carte 169) : lien permanent vers le message cité", () => {
  const html = parseBBCode("[quote=user_1|post_1|Jean]bonjour[/quote]");
  assert.match(html, /href="\/forum\/post\/post_1"/);
  assert.doesNotMatch(html, /href="#post-/);
});

test("citations (carte 169) : « Par @… » seulement si l'auteur du message cité correspond", () => {
  const map = { post_1: { isDeleted: false, isModerated: false, authorId: "user_1", authorName: "Jean <b>" } };
  // Bon auteur : l'onglet affiche le pseudo de la base (échappé), pas celui écrit dans la balise
  const genuine = parseBBCode("[quote=user_1|post_1|Faux nom]bonjour[/quote]", map);
  assert.match(genuine, /@Jean &lt;b&gt;/);
  assert.doesNotMatch(genuine, /Faux nom/);
  // Citation forgée : le message existe mais n'est pas de ce membre
  const forged = parseBBCode("[quote=user_2|post_1|Paul]texte inventé[/quote]", map);
  assert.doesNotMatch(forged, /Par&nbsp;/);
  assert.match(forged, /texte inventé/);
  // Message cité inconnu, ou citation sans message : pas d'onglet « Par @… » sur les pages du forum
  assert.doesNotMatch(parseBBCode("[quote=user_1|inconnu|Jean]x[/quote]", map), /Par&nbsp;/);
  assert.doesNotMatch(parseBBCode("[quote=user_1||Jean]x[/quote]", map), /Par&nbsp;/);
  // Sans état des messages cités (aperçu, messagerie), la balise reste affichée telle qu'elle est écrite
  assert.match(parseBBCode("[quote=user_2|post_1|Paul]x[/quote]"), /@Paul/);
});

test("[mark] surligne sans laisser passer de HTML", () => {
  const html = parseBBCode('[mark]texte <img src=x onerror=alert(1)>[/mark]');
  assert.match(html, /<mark class="bb-mark">texte &lt;img/);
  assert.doesNotMatch(html, /<img/);
});

test("[wiki] : lien vers la page du wiki, avec son repère d'aperçu (carte 229)", () => {
  const relative = parseBBCode("Voir [wiki=esquive]Esquive[/wiki].", undefined, undefined, { wikiBaseUrl: "" });
  assert.match(relative, /<a href="\/fiche\/esquive" data-wiki-slug="esquive" class="bb-wiki-link">Esquive<\/a>/);
  const external = parseBBCode("[wiki]blocage[/wiki]", undefined, undefined, { wikiBaseUrl: "https://regles.example/" });
  assert.match(external, /href="https:\/\/regles\.example\/fiche\/blocage"/);
  assert.match(external, /target="_blank"/);
});

test("[wiki] : sans adresse du wiki ou avec une adresse piégée, le texte reste sans lien", () => {
  assert.equal(parseBBCode("[wiki=esquive]Esquive[/wiki]").includes("<a"), false);
  assert.equal(parseBBCode("[wiki]javascript:alert(1)[/wiki]", undefined, undefined, { wikiBaseUrl: "" }).includes("<a"), false);
  assert.equal(parseBBCode("[wiki=esquive]x[/wiki]", undefined, undefined, { wikiBaseUrl: "javascript:alert(1)//" }).includes("<a"), false);
  assert.equal(parseBBCode('[wiki=esquive]" onmouseover="alert(1)[/wiki]', undefined, undefined, { wikiBaseUrl: "" }).includes(' onmouseover="'), false);
});

test("[anchor] et [goto] : repère et renvoi dans la même page (carte 229)", () => {
  assert.match(parseBBCode("Note[anchor=note-1]"), /<span id="note-1" class="bb-anchor"><\/span>/);
  assert.match(parseBBCode("Voir [goto=note-1]la note[/goto]"), /<a href="#note-1" class="bb-goto">la note<\/a>/);
  assert.equal(parseBBCode('[anchor=x" onmouseover="alert(1)]').includes("onmouseover=\""), false);
  assert.equal(parseBBCode("[goto=javascript:alert(1)]x[/goto]").includes("<a"), false);
});

test("un intertitre ne perd sa marge haute que s'il ouvre le texte ou un bloc", () => {
  assert.match(parseBBCode("[title=a]A[/title]\nTexte"), /^<h3 id="a" class="bb-title bb-title-first">/);
  assert.match(parseBBCode("Texte.\n\n[title=b]B[/title]\nSuite"), /Texte\.<h3 id="b" class="bb-title">/);
  assert.match(parseBBCode("[box][title=c]C[/title]\nExemple[/box]"), /<div class="bb-box"><h3 id="c" class="bb-title bb-title-first">/);
});

test("[code] et [noparse] montrent les balises telles quelles", () => {
  const block = parseBBCode("[code][b]gras[/b]\n[url=javascript:alert(1)]x[/url][/code]");
  assert.match(block, /<pre[^>]*>&#91;b&#93;gras&#91;\/b&#93;<br \/>&#91;url=javascript:alert\(1\)&#93;x&#91;\/url&#93;<\/pre>/);
  assert.doesNotMatch(block, /<strong>|<a /);
  assert.equal(parseBBCode("Écris [noparse][i]x[/i][/noparse] !"), 'Écris <code class="bb-inline-code">&#91;i&#93;x&#91;/i&#93;</code> !');
  assert.equal(parseBBCode("a\u0000verbatim0\u0000b"), "averbatim0b");
});

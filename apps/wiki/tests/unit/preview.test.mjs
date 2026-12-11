/** Tests unitaires de la petite carte des pages (lib/preview.ts, @bbfrance/wiki-preview, carte 229). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { allowedPreviewOrigin, buildPreview } from "../../lib/preview.ts";
import { hasCard, readWikiPreview, wikiSlugFromLink } from "../../../../packages/wiki-preview/src/preview.ts";

test("un Star Player donne ses caractéristiques, son coût et ses compétences", () => {
  const preview = buildPreview({
    slug: "griff-oberwald",
    title: "Griff Oberwald",
    type: "STAR_PLAYER",
    fields: { ma: "7", st: "4", ag: "2+", pa: "3+", av: "9+", cost: 280000, skills: ["Blocage", "Esquive", "Glissade Contrôlée", "Joueur Déloyal", "Plongeon", "Pro", "Sprint"], image: "https://i.ibb.co/abc/griff.png" },
  });
  assert.equal(preview.path, "/star-players/griff-oberwald");
  assert.deepEqual(preview.stats.map((s) => s.label), ["M", "F", "AG", "CP", "AR"]);
  assert.ok(preview.facts.some((f) => f.value === "280 000 po" || f.value.endsWith(" po")));
  assert.ok(preview.facts.find((f) => f.value.startsWith("Blocage")));
  assert.equal(preview.image, "https://i.ibb.co/abc/griff.png");
  assert.equal(hasCard(preview), true);
});

test("une règle sans champ n'a pas de carte : titre et rubrique seulement", () => {
  const preview = buildPreview({ slug: "touchdown", title: "Touchdown", type: "RULE", fields: {} });
  assert.equal(hasCard(preview), false);
  assert.equal(preview.kind, "règle");
});

test("une image qui n'est pas chez ImgBB est retirée, à l'envoi comme à la lecture", () => {
  assert.equal(buildPreview({ slug: "x", title: "X", type: "RULE", fields: { image: "https://evil.example/x.png" } }).image, undefined);
  const read = readWikiPreview({ slug: "x", title: "X", kind: "règle", path: "/regles/x", image: "javascript:alert(1)", stats: [], facts: [{ label: "A", value: 3 }] });
  assert.equal(read?.image, undefined);
  assert.deepEqual(read?.facts, []);
});

test("une réponse qui n'est pas un aperçu est refusée", () => {
  assert.equal(readWikiPreview(null), null);
  assert.equal(readWikiPreview({ slug: "../admin", title: "X", path: "/x" }), null);
  assert.equal(readWikiPreview({ slug: "x", title: "X", path: "https://evil.example" }), null);
});

test("seules les origines réglées peuvent lire les aperçus", () => {
  assert.equal(allowedPreviewOrigin("https://francebb.breakyt.fr", "https://francebb.breakyt.fr, http://localhost:3000"), "https://francebb.breakyt.fr");
  assert.equal(allowedPreviewOrigin("https://evil.example", "https://francebb.breakyt.fr"), null);
  assert.equal(allowedPreviewOrigin("https://francebb.breakyt.fr", undefined), null);
});

test("un lien vers une page du wiki est reconnu, un autre lien non", () => {
  const link = (href, wikiSlug) => ({ href, dataset: wikiSlug ? { wikiSlug } : {} });
  assert.equal(wikiSlugFromLink(link("https://x/y", "esquive"), "https://regles.example", "https://site.example"), "esquive");
  assert.equal(wikiSlugFromLink(link("https://regles.example/fiche/blocage"), "https://regles.example", "https://site.example"), "blocage");
  assert.equal(wikiSlugFromLink(link("https://evil.example/fiche/blocage"), "https://regles.example", "https://site.example"), null);
  assert.equal(wikiSlugFromLink(link("/fiche/garde"), "", "https://regles.example"), "garde");
  assert.equal(wikiSlugFromLink(link("/forum/topic/1"), "", "https://regles.example"), null);
});

test("une longue liste dit combien d'éléments restent", () => {
  const preview = buildPreview({ slug: "x", title: "X", type: "STAR_PLAYER", fields: { skills: ["a", "b", "c", "d", "e", "f", "g", "h", "i", "j"] } });
  assert.equal(preview.facts[0].value, "a, b, c, d, e, f, g, h et 2 autres");
});

test("une image de Games Workshop est acceptée avec son crédit, et retirée si le contenu GW est masqué", () => {
  const fields = { image: "https://assets.warhammer-community.com/team.jpg" };
  const shown = buildPreview({ slug: "x", title: "X", type: "TEAM", fields });
  assert.equal(shown.image, fields.image);
  assert.equal(shown.imageCredit, "© Games Workshop");
  assert.equal(buildPreview({ slug: "x", title: "X", type: "TEAM", fields }, true).image, undefined);
  assert.equal(buildPreview({ slug: "x", title: "X", type: "TEAM", fields: { image: "https://evil.example/a.jpg" } }).image, undefined);
});

test("extrait de l'aperçu : texte simple, sans ambiance ni balises, coupé sur un mot", async () => {
  const { plainExcerpt } = await import("../../lib/preview.ts");
  assert.equal(plainExcerpt("Une fois par Tour, ce joueur peut [wiki=esquive]Esquiver[/wiki] [faq]encore[/faq]."), "Une fois par Tour, ce joueur peut Esquiver encore.");
  const lede = `[b]${"x".repeat(170)}[/b]\nLa règle.`;
  assert.equal(plainExcerpt(lede), "La règle.");
  const long = plainExcerpt("mot ".repeat(200));
  assert.ok(long.endsWith("…") && long.length <= 281);
  assert.equal(plainExcerpt("[list][/list]"), undefined);
});

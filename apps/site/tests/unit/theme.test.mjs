/** Tests unitaires du thème commun à tous les services (packages/ui/src/theme.ts, option A du 11/12/2026). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_THEME, resolveTheme, safeCookieDomain, themeCookieString } from "../../../../packages/ui/src/theme.ts";

test("le cookie gagne, puis le profil, puis le thème par défaut", () => {
  assert.equal(resolveTheme("naf", "vestiaire"), "naf");
  assert.equal(resolveTheme(undefined, "vestiaire"), "vestiaire");
  assert.equal(resolveTheme("inconnu", "aussi-inconnu"), DEFAULT_THEME);
});

test("le cookie est partagé seulement avec un domaine valide", () => {
  assert.match(themeCookieString("naf", { domain: ".breakyt.fr", secure: true }), /; Domain=\.breakyt\.fr; Secure$/);
  assert.equal(themeCookieString("naf", { domain: "evil; Domain=x" }).includes("Domain"), false);
  assert.equal(safeCookieDomain("localhost"), undefined);
});

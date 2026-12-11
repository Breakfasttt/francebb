/** Tests unitaires des droits du wiki (lib/wikiRoles.ts, cartes 229 et 230). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { MAX_EDITS_PER_HOUR, bootstrapAdminSubs, canEdit, isAdmin, overEditLimit } from "../../lib/wikiRoles.ts";

const contributor = { id: "c", role: "CONTRIBUTOR", isBanned: false };
const admin = { id: "a", role: "ADMIN", isBanned: false };
const bannedAdmin = { id: "b", role: "ADMIN", isBanned: true };

test("un visiteur et un banni ne font rien", () => {
  assert.equal(canEdit(null), false);
  assert.equal(canEdit(bannedAdmin), false);
  assert.equal(isAdmin(bannedAdmin), false);
});

test("toute personne connectée publie ; seul l'admin administre", () => {
  assert.equal(canEdit(contributor), true);
  assert.equal(isAdmin(contributor), false);
  assert.equal(isAdmin(admin), true);
});

test("limite de modifications par heure", () => {
  assert.equal(overEditLimit(MAX_EDITS_PER_HOUR - 1), false);
  assert.equal(overEditLimit(MAX_EDITS_PER_HOUR), true);
});

test("admins de départ lus dans le réglage", () => {
  assert.deepEqual([...bootstrapAdminSubs(" a, b ,,")], ["a", "b"]);
  assert.equal(bootstrapAdminSubs(undefined).size, 0);
});

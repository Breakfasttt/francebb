/** Tests unitaires des droits du wiki (lib/wikiRoles.ts, carte 229). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { bootstrapAdminSubs, canPropose, canReview, canReviewRevision, isAdmin } from "../../lib/wikiRoles.ts";

const contributor = { id: "c", role: "CONTRIBUTOR", isBanned: false };
const reviewer = { id: "r", role: "REVIEWER", isBanned: false };
const admin = { id: "a", role: "ADMIN", isBanned: false };
const bannedAdmin = { id: "b", role: "ADMIN", isBanned: true };

test("un visiteur et un banni ne font rien", () => {
  assert.equal(canPropose(null), false);
  assert.equal(canPropose(bannedAdmin), false);
  assert.equal(canReview(bannedAdmin), false);
  assert.equal(isAdmin(bannedAdmin), false);
});

test("un contributeur propose mais ne valide pas", () => {
  assert.equal(canPropose(contributor), true);
  assert.equal(canReview(contributor), false);
  assert.equal(canReviewRevision(contributor, "x"), false);
});

test("un relecteur ne valide pas sa propre proposition, un admin si", () => {
  assert.equal(canReviewRevision(reviewer, "c"), true);
  assert.equal(canReviewRevision(reviewer, "r"), false);
  assert.equal(canReviewRevision(admin, "a"), true);
  assert.equal(canReviewRevision(reviewer, null), true);
});

test("WIKI_ADMIN_SUBS : liste nettoyée", () => {
  assert.deepEqual([...bootstrapAdminSubs(" s1, ,s2 ")], ["s1", "s2"]);
  assert.equal(bootstrapAdminSubs(undefined).size, 0);
});
